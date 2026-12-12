"""Read-only inventory, no automatic rewriting of ambiguous source files."""
import csv,json,re,sys
from pathlib import Path
from collections import Counter
from openpyxl import load_workbook

root=Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).resolve().parent.parent)
out=[]
def suspicious(s):
    return bool(re.search(r'(?:Ã.|Â.|Ø.|Ù.|�){2,}',s))
for p in sorted(root.rglob('*')):
    if not p.is_file() or p.suffix.lower() not in {'.csv','.xlsx'}: continue
    result={'path':str(p.relative_to(root)),'type':p.suffix.lower(),'suspicious_cells':0,'arabic_cells':0,'status':'ok'}
    try:
        if p.suffix.lower()=='.csv':
            result['utf8_bom']=p.read_bytes()[:3]==b'\xef\xbb\xbf'
            with p.open(encoding='utf-8-sig',newline='') as f:
                for row in csv.reader(f):
                    for text in row:
                        result['suspicious_cells']+=suspicious(text)
                        result['arabic_cells']+=bool(re.search(r'[\u0600-\u06ff]',text))
        else:
            w=load_workbook(p,read_only=True,data_only=False)
            for s in w:
                for row in s.iter_rows(values_only=True):
                    for text in row:
                        if isinstance(text,str):
                            result['suspicious_cells']+=suspicious(text)
                            result['arabic_cells']+=bool(re.search(r'[\u0600-\u06ff]',text))
            w.close()
    except Exception as e: result['status']='read_error';result['error']=str(e)
    out.append(result)
print(json.dumps(out,ensure_ascii=False,indent=2))
