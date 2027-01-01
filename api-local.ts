// Local-only simulated identities. Never deploy this adapter.
export const getChatGPTUser=async(req:Request)=>{
 const role=req.headers.get('cookie')?.match(/(?:^|;\s*)kdLocal=(guest|buddy)(?:;|$)/)?.[1];
 return role==='guest'?null:{userId:role==='buddy'?'local-buddy':'local-developer'};
};
export const chatGPTSignInPath=(_path:string)=>'/#community';
export const chatGPTSignOutPath=(_path:string)=>'/#community';
