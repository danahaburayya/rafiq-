"""Stage GoEmotions train nervousness examples for translation/review, not model training."""
import argparse,csv,hashlib,json,urllib.request
from pathlib import Path
BASE='https://raw.githubusercontent.com/google-research/google-research/master/goemotions/data/'
p=argparse.ArgumentParser(); p.add_argument('--train',type=Path,help='Existing official train.tsv (offline mode)');p.add_argument('--emotions',type=Path,help='Existing official emotions.txt (offline mode)');p.add_argument('--out',type=Path,default=Path('goemotions_nervousness_review.csv'));a=p.parse_args()
if bool(a.train)!=bool(a.emotions): p.error('Supply both --train and --emotions, or neither')
def fetch(name):
    with urllib.request.urlopen(BASE+name,timeout=45) as r: return r.read()
raw_train=a.train.read_bytes() if a.train else fetch('train.tsv')
raw_labels=a.emotions.read_bytes() if a.emotions else fetch('emotions.txt')
names=raw_labels.decode('utf-8-sig').splitlines(); nervous=names.index('nervousness')
output=[];ids=set()
for row in csv.reader(raw_train.decode('utf-8-sig').splitlines(),delimiter='\t'):
    if len(row)!=3: raise ValueError('Unexpected GoEmotions train row')
    text,labels,record_id=row; indexes=[int(v) for v in labels.split(',')]
    if nervous in indexes:
        if record_id in ids: raise ValueError('Duplicate source ID')
        ids.add(record_id);output.append([record_id,text,'|'.join(names[i] for i in indexes),'train','', 'pending_translation_and_independent_review'])
if not output: raise ValueError('No nervousness records; check source format')
with a.out.open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f);w.writerow(['source_id','english_text','source_labels','source_split','arabic_translation','status']);w.writerows(output)
manifest={'source':'Google GoEmotions','train_sha256':hashlib.sha256(raw_train).hexdigest(),'labels_sha256':hashlib.sha256(raw_labels).hexdigest(),'rows':len(output),'warnings':'Not translated, reviewed, relabelled, or approved for training. Nervousness is not automatically anxiety. Data license and privacy constraints apply.'}
a.out.with_suffix('.manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
print(json.dumps(manifest,indent=2))
