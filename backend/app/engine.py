"""Transparent planning model. Effects/costs are assumptions, not predictions."""
import math
from ortools.sat.python import cp_model
OPTIONS = {
 'trees': {'label':'Tree plantation','cost_lakh':6,'effect':0.16,'unit':'100 trees','years':5},
 'roofs': {'label':'Cool roofs','cost_lakh':8,'effect':0.20,'unit':'1,000 m² roof coating','years':1},
 'parks': {'label':'Pocket parks','cost_lakh':18,'effect':0.28,'unit':'1,000 m² pocket park','years':3},
 'corridors': {'label':'Green corridors','cost_lakh':12,'effect':0.22,'unit':'500 m roadside corridor','years':5},
}
def risk(p):
 if p.get('lst') is None:return None
 # Fixed anchors enable before/after comparison; not a health-risk model.
 heat=max(0,min(1,(p['lst']-28)/18))
 vegetation=max(0,min(1,1-(p['ndvi']+0.1)/0.8)) if p.get('ndvi') is not None else .5
 built=max(0,min(1,(p['ndbi']+.3)/.8)) if p.get('ndbi') is not None else .5
 return round(100*(.65*heat+.2*vegetation+.15*built),1)
def capacity(p,kind):
 # Proxies only; no cadastral/ownership suitability asserted.
 a=p['area_km2'];b=max(.15,min(.8,(p.get('ndbi') or 0)+.4))
 return max(1,min(12,int(a*({'trees':4,'roofs':8*b,'parks':1.5,'corridors':2}[kind]))))
def effect(p,kind):
 ndvi=p.get('ndvi') if p.get('ndvi') is not None else .25
 ndbi=p.get('ndbi') if p.get('ndbi') is not None else .15
 suitability=(1-ndvi) if kind in ('trees','parks','corridors') else (.6+ndbi)
 # Area-normalized ward-average LST effect, not air-temperature reduction.
 return OPTIONS[kind]['effect']*max(.2,suitability)/max(.5,p['area_km2'])
def simulate(wards,allocations):
 byid={p['id']:p for p in wards};seen=set();rows=[];total=0
 for alloc in allocations:
  wid=alloc['ward_id']
  if wid not in byid:raise ValueError(f'Unknown ward: {wid}')
  if wid in seen:raise ValueError('A ward may appear only once')
  seen.add(wid);p=byid[wid]
  if p.get('lst') is None:raise ValueError(f'Ward {wid} has insufficient satellite coverage')
  raw=0;cost=0
  for kind,o in OPTIONS.items():
   n=alloc.get(kind,0)
   if n>capacity(p,kind):raise ValueError(f'{kind} exceeds Ward {wid} planning capacity of {capacity(p,kind)}')
   raw+=n*effect(p,kind);cost+=n*o['cost_lakh']
  # Conservative cap. Additive below cap; optimizer enforces same cap.
  delta=min(2.0,raw)
  rows.append({'ward_id':wid,'before':p['lst'],'after':round(p['lst']-delta,3),'cooling_c':round(delta,3),'cost_lakh':cost,'population':p['population'],'risk_before':risk(p),'risk_after':risk({**p,'lst':p['lst']-delta}),'allocation':alloc})
  total+=cost
 pop=sum(byid[r['ward_id']]['population'] for r in rows if r['cost_lakh']>0)
 weighted=sum(r['cooling_c']*r['population'] for r in rows)/max(1,sum(p['population'] for p in wards))
 selected_weighted=(sum(r['cooling_c']*r['population'] for r in rows if r['cost_lakh']>0)/pop) if pop>0 else 0.0
 return {'cost_lakh':total,'population_in_selected_wards':pop,'city_population_weighted_cooling_c':round(weighted,4),'selected_wards_population_weighted_cooling_c':round(selected_weighted,4),'rows':rows,'disclaimer':'Illustrative mature-intervention surface-temperature effects; not validated predictions. Population is an exposure proxy, not the number of people directly cooled.'}
def optimize(wards,budget,kinds,ids=None,equity=False,time_limit=10.0):
 selected=[p for p in wards if p.get('lst') is not None and (ids is None or p['id'] in ids)]
 model=cp_model.CpModel();variables={};benefits=[];costs=[]
 for p in selected:
  ward_terms=[]
  for kind in kinds:
   n=model.new_int_var(0,capacity(p,kind),f'{p["id"]}_{kind}');variables[(p['id'],kind)]=n
   costs.append(n*OPTIONS[kind]['cost_lakh'])
   unit=round(effect(p,kind)*100000)
   ward_terms.append(n*unit)
   # Equity priority is an explicit higher-risk weight, not a guarantee.
   weight=(1+(risk(p) or 0)/100) if equity else 1
   benefits.append(n*round(effect(p,kind)*p['population']*weight*100))
  model.add(sum(ward_terms)<=200000)
 model.add(sum(costs)<=math.floor(budget))
 model.maximize(sum(benefits))
 solver=cp_model.CpSolver();solver.parameters.max_time_in_seconds=max(0.05,float(time_limit));solver.parameters.num_search_workers=1;solver.parameters.random_seed=42
 status=solver.solve(model)
 if status not in (cp_model.OPTIMAL,cp_model.FEASIBLE):return {'status':solver.status_name(status),'allocations':[], 'result':None}
 allocations=[]
 for p in selected:
  a={'ward_id':p['id'],**{k:solver.value(variables[(p['id'],k)]) if (p['id'],k) in variables else 0 for k in OPTIONS}}
  if any(a[k] for k in OPTIONS):allocations.append(a)
 result=simulate(wards,allocations)
 return {'status':solver.status_name(status),'objective':'population × modeled LST reduction'+(' × heat-risk weight' if equity else ''),'objective_value':solver.objective_value,'best_bound':solver.best_objective_bound,'budget_lakh':budget,'unspent_lakh':round(budget-result['cost_lakh'],2),'allocations':allocations,'result':result}
def recommendations(p):
 ranked=[]
 for kind,o in OPTIONS.items():
  reasons={'trees':'Adds shade and canopy where vegetation is sparse. Requires irrigation and survival monitoring.','roofs':'Prioritizes reflective surfaces in built-up areas. Roof suitability and owner consent need field checks.','parks':'Adds a small vegetated refuge. Requires verified vacant land and maintenance.','corridors':'Adds shade along walking routes. Road rights-of-way and underground utilities need verification.'}
  ranked.append({**o,'kind':kind,'capacity':capacity(p,kind),'estimated_cooling_per_unit':round(effect(p,kind),3),'score':effect(p,kind)/o['cost_lakh'],'reason':reasons[kind]})
 return sorted(ranked,key=lambda r:r['score'],reverse=True)
