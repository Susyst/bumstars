import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions'; import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
import {resample,prune,mergeDocuments,dedup,unpartition} from '@gltf-transform/functions';
await MeshoptDecoder.ready; const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [dir,out,...names]=process.argv.slice(2);
const strip=(doc,name)=>{const r=doc.getRoot();const a=r.listAnimations()[0];a.setName(name.replaceAll('-','_'));
 for(const c of a.listChannels()){const n=c.getTargetNode()?.getName(),p=c.getTargetPath();if(!n||p==='scale'||n.includes('leaf')||(p==='translation'&&n!=='pelvis')){const s=c.getSampler();c.dispose();if(s)s.dispose()}}return a};
const base=await io.read(`${dir}/${names[0]}.glb`);strip(base,names[0]);const nodes=new Map(base.getRoot().listNodes().map(n=>[n.getName(),n]));
const buf=base.getRoot().listBuffers()[0];
for(const n of names.slice(1)){const d=await io.read(`${dir}/${n}.glb`);const a=strip(d,n);const na=base.createAnimation(n.replaceAll('-','_'));
 for(const c of a.listChannels()){const s=c.getSampler();const cp=x=>base.createAccessor().setType(x.getType()).setArray(x.getArray().slice()).setNormalized(x.getNormalized()).setBuffer(buf);
  const ns=base.createAnimationSampler().setInput(cp(s.getInput())).setOutput(cp(s.getOutput())).setInterpolation(s.getInterpolation());na.addSampler(ns);
  na.addChannel(base.createAnimationChannel().setTargetNode(nodes.get(c.getTargetNode().getName())).setTargetPath(c.getTargetPath()).setSampler(ns))}}
await base.transform(resample(),dedup(),unpartition());for(const e of base.getRoot().listExtensionsUsed())e.dispose();
await io.write(out,base);for(const a of base.getRoot().listAnimations()){let m=0;for(const s of a.listSamplers())m=Math.max(m,s.getInput().getMax([])[0]);console.log(a.getName(),m.toFixed(2),a.listChannels().length)}
