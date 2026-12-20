import argparse,json,time,os
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--lane',choices=['research','writing','visual','text-eval','visual-eval','site-pingyao','site-jinci','site-shuanglin','site-wall']);p.add_argument('--route',required=True);p.add_argument('--action',required=True);p.add_argument('--stage',choices=['working','checkpoint'],default='working');a=p.parse_args()
r=Path(__file__).resolve().parent;t=time.time();target=r/('parallel-'+a.lane+'-activity.json' if a.lane else 'current-activity.json')
try: old=json.loads(target.read_text(encoding='utf-8'))
except (OSError,ValueError): old={}
start=old.get('started_at',t) if old.get('route')==a.route and old.get('action')==a.action and old.get('stage')=='working' else t
v={'route':a.route,'action':a.action[:240],'stage':a.stage,'started_at':start,'updated_at':t,'source':'k3_report'}
tmp=r/(target.stem+'.'+str(os.getpid())+'.tmp');tmp.write_text(json.dumps(v,ensure_ascii=False),encoding='utf-8');os.replace(tmp,target)
print('Activity saved')
