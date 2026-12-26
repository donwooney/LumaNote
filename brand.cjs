const fs=require('fs'),req=require('module').createRequire(require('path').resolve('source/marktext-0.24.0/packages/desktop/package.json')),r=req('resedit')
async function main(){
const exe=r.NtExecutable.from(fs.readFileSync('../v23/validation-runtime/marktext.exe'),{ignoreCert:true}),res=r.NtExecutableResource.from(exe)
const icons=r.Data.IconFile.from(fs.readFileSync('LumaNote.ico')).icons.map(i=>i.data)
r.Resource.IconGroupEntry.replaceIconsForResource(res.entries,1,1033,icons)
const v=r.Resource.VersionInfo.fromEntries(res.entries)[0]
v.setStringValues({lang:1033,codepage:1200},{ProductName:'星页 LumaNote',FileDescription:'星页 LumaNote 2.6.0',InternalName:'LumaNote',OriginalFilename:'LumaNote.exe'})
v.setFileVersion(2,6,0,0);v.setProductVersion(2,6,0,0);v.outputToResourceEntries(res.entries)
res.outputResource(exe)
fs.writeFileSync('../../outputs/LumaNote-2.6.0/LumaNote.exe',Buffer.from(exe.generate()))
}
main()


