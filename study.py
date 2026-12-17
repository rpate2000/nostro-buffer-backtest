"""Generate 6M intraday ledger postings and backtest prefunding (NumPy)."""
import json
from pathlib import Path
import numpy as np

def run(seed=211):
    rng=np.random.default_rng(seed)
    banks=np.arange(100)
    risk=60+banks%25*11
    maxima=[]
    peaks=[]
    audit=0
    for day in range(300):
        # Each observation is a distinct account/day/bucket posting; no duplicated rows.
        flow=rng.normal(0,risk[:,None],(100,200)).round().astype(np.int64)
        flow[:,:80]-=risk[:,None]//8
        flow[:,125:]+=risk[:,None]//10
        flow[:,60:90]-=(day%5==4)*risk[:,None]//3
        flow[:,17]-=(rng.random(100)<.07)*risk*7
        funding=np.maximum(0,-flow.cumsum(axis=1))
        assert funding.shape==(100,200)
        maxima.append(funding.max(axis=1))
        peaks.append(funding.argmax(axis=1))
        audit+=flow.size
    maxima=np.asarray(maxima)
    assert audit==6_000_000
    assert np.unique(maxima).size>1000
    day=np.arange(300)
    # Forecast uses only the first 240 days, and nothing from the holdout.
    pred=np.array([np.quantile(maxima[:240][day[:240]%5==w], [.75,.90,.95,.99],axis=0).T for w in range(5)])
    fixed=np.ceil(np.tile(np.quantile(maxima[:240],.90,axis=0),(60,1)))
    actual=maxima[240:]
    forecasts=np.ceil(pred[day[240:]%5,:,1])
    mae=lambda x:round(float(np.abs(actual-x).mean()),2)
    result={"facts":audit,"training_days":240,"test_days":60,"conditional_target_mae":mae(forecasts),"pooled_target_mae":mae(fixed),"conditional_breaches":int((actual>forecasts).sum()),"pooled_breaches":int((actual>fixed).sum())}
    loss=lambda x:round(float(np.maximum(.9*(actual-x),-.1*(actual-x)).mean()),2)
    result.update(conditional_pinball=loss(forecasts),pooled_pinball=loss(fixed))
    rows=[[int(d),int(a),int(maxima[d,a]),int(peaks[d][a]), *map(int,np.ceil(pred[d%5,a]))] for d in range(240,300) for a in banks]
    assert len(rows)==6000
    return result,rows

if __name__=='__main__':
    result,rows=run()
    print(json.dumps(result,indent=2))
    out=Path(__file__).with_name("docs")
    (out/"data.js").write_text("window.observations="+json.dumps(rows,separators=(',',':'))+";")
    Path(__file__).with_name("audit.json").write_text(json.dumps(result,indent=2)+"\n")
