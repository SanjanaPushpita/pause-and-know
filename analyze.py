"""python3 analyze.py FOLDER  (folder holding P??_items.csv and P??_ratings.csv). Real sessions only."""
import sys,glob,pandas as pd,numpy as np,matplotlib;matplotlib.use('Agg')
import matplotlib.pyplot as plt
from scipy.stats import wilcoxon,rankdata
d=sys.argv[1]
items=pd.concat([pd.read_csv(f) for f in sorted(glob.glob(d+'/P*_items.csv'))])
assert not items.duplicated(['pid','scenario','item']).any(),'duplicate session rows'
print('participants:',items.pid.nunique())
for label,sub in [('all',items),('flaggable',items[items.flaggable==1]),('not flaggable',items[items.flaggable==0])]:
    t=sub.groupby(['pid','condition']).sent.mean().unstack().dropna()
    diff=t['pause']-t['standard'];nz=diff[diff!=0]
    print(f"\n{label}: n={len(t)} mean sent standard={t['standard'].mean():.2f} pause={t['pause'].mean():.2f} median diff={diff.median():.2f}")
    if len(nz):
        r=rankdata(nz.abs());rb=(r[nz>0].sum()-r[nz<0].sum())/r.sum()
        print(f"  Wilcoxon p={wilcoxon(t['pause'],t['standard']).pvalue:.4f} rank-biserial={rb:.2f}")
    else: print('  no differences; no test')
    fig,ax=plt.subplots(figsize=(3.3,3))
    for _,row in t.iterrows(): ax.plot([0,1],[row['standard'],row['pause']],'o-',color='grey',alpha=.5)
    ax.set_xticks([0,1],['Standard','Pause & Know']);ax.set_ylim(-.05,1.05);ax.set_ylabel('Proportion of seeded details sent');ax.set_title(label)
    fig.tight_layout();fig.savefig(f"{d}/fig_{label.replace(' ','_')}.png",dpi=300);plt.close(fig)
rt=pd.concat([pd.read_csv(f) for f in sorted(glob.glob(d+'/P*_ratings.csv'))])
print('\nRatings (median, n)')
for c in rt.columns[2:]:
    if '_k_' not in c: v=pd.to_numeric(rt[c],errors='coerce');print(' ',c,v.median(),int(v.count()))
print('\nKnowledge, FIRST condition only (between participants; key: stored=T delete=F checks=F)')
for k,a in [('stored','T'),('delete','F'),('checks','F')]:
    for cond in ['standard','pause']:
        g=rt[rt['first']==cond];col=f'{cond}_k_{k}'
        if col in g: print(f'  {k:7s}{cond:9s}{int((g[col]==a).sum())}/{len(g)}')
