"""Install Khalid's verified checkpoint; does not load pickle or download code."""
import argparse, hashlib, json, shutil, tempfile, zipfile
from pathlib import Path

EXPECTED='6b83073fa4b30b311c2e4152c54028a88cbd89f8dad630f3d284a791ab0019d3'
FILES=('config.json','model.safetensors','special_tokens_map.json','tokenizer.json','tokenizer_config.json','vocab.txt')
LABELS=('anger','anxiety','fear','positive_mood','sadness')
p=argparse.ArgumentParser(); p.add_argument('archive',type=Path); p.add_argument('--project',type=Path,default=Path(__file__).resolve().parent.parent/'rafiq_mvp_v5'); a=p.parse_args()
h=hashlib.sha256()
with a.archive.open('rb') as f:
    for chunk in iter(lambda:f.read(1024*1024),b''): h.update(chunk)
if h.hexdigest()!=EXPECTED: raise SystemExit('Archive checksum does not match the verified checkpoint. Stopping.')
target=a.project/'model'/'marbert_v15'/'best_model'
if target.exists(): raise SystemExit('Target already exists; no files overwritten: '+str(target))
with zipfile.ZipFile(a.archive) as z:
    names=set(z.namelist()); required=['best_model/'+name for name in FILES]
    if not set(required).issubset(names): raise SystemExit('Required checkpoint files are missing')
    config=json.loads(z.read('best_model/config.json'))
    if tuple(config['id2label'][str(i)] for i in range(5))!=LABELS: raise SystemExit('Unexpected label mapping')
    target.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        staging=Path(tmp)/'best_model'; staging.mkdir()
        for name in FILES:
            with z.open('best_model/'+name) as src, (staging/name).open('wb') as dst: shutil.copyfileobj(src,dst)
        staging.rename(target)
print('Checkpoint installed:',target)
print('Research opt-in only: set RAFIQ_ARABIC_EMOTION_BACKEND=marbert. It is not clinically validated.')
