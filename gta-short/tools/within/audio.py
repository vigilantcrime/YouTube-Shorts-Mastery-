import numpy as np, wave, sys
sr=48000; D=36.0; n=int(sr*D); t=np.arange(n)/sr; out=np.zeros(n)
def note(f0,st,dur,amp):
    i0=int(st*sr); m=min(n-i0,int((dur+2.5)*sr)); tt=np.arange(m)/sr
    s=sum(np.sin(2*np.pi*f0*k*tt)/k**1.6 for k in range(1,6))*np.exp(-tt*1.6)
    out[i0:i0+m]+=amp*s*np.minimum(1,tt*200)
def pad(fs,st,dur,amp):
    i0=int(st*sr); m=min(n-i0,int(dur*sr)); tt=np.arange(m)/sr
    env=np.minimum(1,tt/1.5)*np.minimum(1,(dur-tt)/1.5)
    out[i0:i0+m]+=amp*env*sum(np.sin(2*np.pi*f*tt*(1+d))  for f in fs for d in (-.003,.003))/len(fs)
hz=lambda m:440*2**((m-69)/12)
prog=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]  # Am F C G
b=60/68*2
for i in range(16):
    st=i*b
    if 18.0<st<19.5: continue
    c=prog[i%4]
    if st>26: c=[57,61,64] if i%2==0 else [50,54,57]  # A major lift
    pad([hz(x) for x in c],st,b+0.3,0.05 if st<12 else 0.08)
    for k,x in enumerate(c+[c[0]+12]): note(hz(x+12),st+k*b/4,b,0.06)
note(hz(76),22.9,3,0.12)  # bouquet drop
out[int(18*sr):int(19.6*sr)]*=0.05
x=np.convolve(out,np.exp(-np.arange(int(sr*1.2))/sr*3)*np.random.default_rng(1).standard_normal(int(sr*1.2))*0.02,'same')
y=out+x; y/=np.abs(y).max()*1.1
st=np.stack([y,y],1); w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st*32767).astype('<i2').tobytes())
