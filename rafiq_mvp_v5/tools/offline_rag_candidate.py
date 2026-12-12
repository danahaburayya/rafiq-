"""Research-only local RAG candidate generator. Not an API or student response."""
import argparse,json,sys,urllib.request
from pathlib import Path
root=Path(__file__).resolve().parent.parent/'rafiq_mvp_v5';sys.path.insert(0,str(root))
from rag.knowledge_base import KnowledgeBase
p=argparse.ArgumentParser(description='Use only synthetic inputs; output requires human expert review.')
p.add_argument('query',help='Synthetic test query; never use real student messages')
p.add_argument('--model',default='qwen2.5:3b-instruct');a=p.parse_args()
items=KnowledgeBase().search(a.query)
if not items: raise SystemExit('No retrieval matches; abstaining, no model call.')
context='\n'.join(f'[{x.chunk_id}] {x.excerpt}' for x in items)
prompt=('Research evaluation only; do not use on actual users. Produce a concise supportive draft grounded only in the context below. '
        'Do not diagnose, prescribe, claim certainty or invent sources. If context is inadequate say so. Cite chunk IDs.\n'
        f'CONTEXT:\n{context}\nSYNTHETIC MESSAGE:\n{a.query}')
body=json.dumps({'model':a.model,'prompt':prompt,'stream':False,'options':{'temperature':0}}).encode()
request=urllib.request.Request('http://127.0.0.1:11434/api/generate',data=body,headers={'Content-Type':'application/json'})
with urllib.request.urlopen(request,timeout=120) as response: answer=json.load(response)
print(json.dumps({'status':'draft_unreviewed_not_for_users','retrieved':[x.as_dict() for x in items],'draft':answer.get('response','')},ensure_ascii=False,indent=2))
