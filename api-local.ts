// Simulated local user only. Replace with trusted, server-verified auth before hosting.
export const getChatGPTUser=async()=>({userId:'local-developer'});
export const chatGPTSignInPath=(_path:string)=>'/#community';
export const chatGPTSignOutPath=(_path:string)=>'/#community';
