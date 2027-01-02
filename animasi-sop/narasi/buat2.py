import sys, json, wave, numpy as np, sherpa_onnx
sys.path.insert(0, '/tmp/claude-0/s/605457458006/scratchpad/tts')
from naskah import NASKAH
D='/tmp/claude-0/s/605457458006/scratchpad/tts/model/sherpa-onnx-supertonic-3-tts-int8-2026-05-11'
sup=sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=D+'/duration_predictor.int8.onnx', text_encoder=D+'/text_encoder.int8.onnx', vector_estimator=D+'/vector_estimator.int8.onnx', vocoder=D+'/vocoder.int8.onnx', tts_json=D+'/tts.json', unicode_indexer=D+'/unicode_indexer.bin', voice_style=D+'/voice.bin')
tts=sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=sup, num_threads=4)))
laporan=[]
for i,(a,b,teks) in enumerate(NASKAH):
    g=sherpa_onnx.GenerationConfig(); g.sid=0; g.speed=1.0; g.extra={'lang':'id'}
    au=tts.generate(teks, g)
    x=np.asarray(au.samples,dtype=np.float32); sr=au.sample_rate
    pcm=(np.clip(x,-1,1)*32767).astype('<i2')
    with wave.open(f'/tmp/claude-0/s/605457458006/scratchpad/tts/wav/bab{i:02d}.wav','wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())
    dur=len(x)/sr; jendela=b-a
    laporan.append(dict(bab=i,mulai=a,selesai=b,jendela=round(jendela,2),durasi=round(dur,2),sisa=round(jendela-dur,2),sr=sr))
    print(f'bab{i:02d} mulai {a:6.1f} jendela {jendela:5.1f}s audio {dur:5.2f}s sisa {jendela-dur:+6.2f}s')
json.dump(laporan,open('/tmp/claude-0/s/605457458006/scratchpad/tts/laporan.json','w'),indent=1)
