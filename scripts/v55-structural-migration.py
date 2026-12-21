"""Read-only structural migration and equivalence checks for V55."""
import pathlib,json,hashlib,runpy,re,sys
root=pathlib.Path(sys.argv[1]).resolve()
out=pathlib.Path(sys.argv[2]).resolve()
out.mkdir(parents=True,exist_ok=True)
b=runpy.run_path(str(root/'scripts/build_public_site.py'))
raw=b['compile_v55'](root,packed=False).decode()
packed=b['compile_v55'](root)
boot_start=raw.index('<style>html.qpjb-fixed-boot body')
boot_end=raw.index('</script>',boot_start)+len('</script>')
boot=raw[boot_start:boot_end]
ready="window.parent.postMessage({type:'qpjb-quizz-ready'},location.origin);"
assert raw.count(ready)==1
source=root/'v55-src'
parts=json.loads((source/'assembly.json').read_text())
# Preserve component files and fingerprints; represent mode-specific fragments as explicit slots.
new=[]
offset=0
for part in parts:
    value=part if isinstance(part,str) else (source/part['file']).read_text()
    end=offset+len(value)
    if offset<=boot_start<end:
        assert isinstance(part,str)
        i=boot_start-offset
        new.extend([value[:i],{'unpacked':boot},value[i:]])
    elif ready in value:
        assert not isinstance(part,str) and value.count(ready)==1
        left,right=value.split(ready)
        for suffix,body in [('before',left),('after',right)]:
            name=part['file']+'.'+suffix+'.js'
            (source/name).write_bytes(body.encode())
            if suffix=='after': new.append({'unpacked':ready})
            new.append({'file':name,'sha256':hashlib.sha256(body.encode()).hexdigest()})
        (source/part['file']).unlink()
    else: new.append(part)
    offset=end
assert sum('unpacked' in p for p in new if isinstance(p,dict))==2
(source/'assembly.json').write_text(json.dumps(new,ensure_ascii=False,indent=2))
p=root/'scripts/build_public_site.py'
s=p.read_text()
a=s.index('def compile_v55('); z=s.index('def pack_v55(',a)
replacement="""def compile_v55(root, *, packed=True):
    source=root/'v55-src'
    parts=json.loads((source/'assembly.json').read_text(encoding='utf-8'))
    chunks=[]
    for part in parts:
        if isinstance(part,str):
            chunks.append(part)
        elif 'unpacked' in part:
            if not packed:
                chunks.append(part['unpacked'])
        else:
            name=safe_path(part['file'])
            data=(source/name).read_bytes()
            if hashlib.sha256(data).hexdigest()!=part['sha256']:
                raise ValueError('V55 source integrity failure: '+str(name))
            chunks.append(data.decode('utf-8'))
    result=''.join(chunks)
    engine=(root/'qpjb-fixed-engine-v55.js').read_bytes()
    sri=base64.b64encode(hashlib.sha256(engine).digest()).decode('ascii')
    if result.count('integrity="sha256-'+sri+'"')!=1:
        raise ValueError('V55 engine integrity failure')
    return pack_v55(result) if packed else result.encode('utf-8')


"""
p.write_text(s[:a]+replacement+s[z:])
b=runpy.run_path(str(p))
assert b['compile_v55'](root,packed=False)==raw.encode()
assert b['compile_v55'](root)==packed
print('STRUCTURAL SLOTS: packed and unpacked byte-identical')
