import subprocess, sys
ts = sys.argv[2:]; out = sys.argv[1]
n = len(ts); cols = 4; rows = (n + cols - 1) // cols; ins = []
for t in ts: ins += ['-i', f'snap-{t}.jpg']
fc = ''.join(f'[{i}:v]scale=480:-2[s{i}];' for i in range(n))
for r in range(rows):
    idx = [r * cols + c for c in range(cols)]
    parts = ''.join(f'[s{i}]' if i < n else '' for i in idx); k = sum(1 for i in idx if i < n)
    fc += parts + f'hstack={k}[h{r}];' if k > 1 else parts + f'null[h{r}];'
fc += ''.join(f'[h{r}]' for r in range(rows)) + (f'vstack={rows}' if rows > 1 else 'null')
subprocess.run(['ffmpeg', '-y', '-v', 'error'] + ins + ['-filter_complex', fc, out], check=True); print('ok', out)
