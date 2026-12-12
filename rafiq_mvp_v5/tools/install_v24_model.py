"""Install the verified v24 result ZIP, or reconstruct it from its three ZIP parts."""
import argparse,hashlib,json,shutil,tempfile,zipfile
from pathlib import Path

EXPECTED='5bf93aa8737d19b904dce4a018502821cb2a8b5fcf6d72c8854cd5f6673491d9'
SIZE=605760259
LABELS=['anger','anxiety','fear','positive_mood','sadness']
FILES=['config.json','model.safetensors','special_tokens_map.json','tokenizer.json','tokenizer_config.json','vocab.txt']
root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('source',type=Path,help='Original result ZIP, or folder containing all 3 part ZIPs');args=p.parse_args()
target=root/'rafiq_mvp_v5/model/marbert_v15/best_model'
if target.exists(): raise SystemExit('Model target already exists; refusing to overwrite: '+str(target))
def sha_file(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    return h.hexdigest()
target.parent.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
    tmp=Path(tmp);source=args.source
    if source.is_dir():
        source=tmp/'model_reconstructed.zip'
        with source.open('xb') as out:
            for i in range(1,4):
                part=args.source/f'Rafiq_v24_part_{i:02d}.zip'
                with zipfile.ZipFile(part) as z:
                    m=json.loads(z.read('manifest.json'))
                    if m['part_number']!=i or m['total_parts']!=3 or m['original_sha256']!=EXPECTED or m['original_size']!=SIZE: raise ValueError('Wrong or inconsistent model part')
                    h=hashlib.sha256()
                    with z.open('part.bin') as stream:
                        for block in iter(lambda:stream.read(1024*1024),b''):h.update(block);out.write(block)
                    if h.hexdigest()!=m['part_sha256']: raise ValueError('Model part checksum mismatch')
                print('Verified part',i)
    if not source.is_file() or source.stat().st_size!=SIZE or sha_file(source)!=EXPECTED:raise ValueError('Model archive hash or size mismatch')
    with zipfile.ZipFile(source) as z:
        config=json.loads(z.read('best_model/config.json'))
        if [config['id2label'][str(i)] for i in range(5)]!=LABELS: raise ValueError('Unexpected label order')
        report=json.loads(z.read('dev_report.json'))
        if report.get('train_rows')!=19227 or report.get('dev_rows')!=2416: raise ValueError('Unexpected report')
        stage=tmp/'best_model';stage.mkdir()
        for name in FILES:
            with z.open('best_model/'+name) as f,(stage/name).open('xb') as dst:shutil.copyfileobj(f,dst)
        (stage/'rafiq_v24_verified_checkpoint.txt').write_text(EXPECTED+'\n',encoding='ascii')
        stage.rename(target)
print('Installed verified v24 MARBERT model:',target)
print('Set RAFIQ_ARABIC_EMOTION_BACKEND=marbert to enable explicitly for local research only.')
