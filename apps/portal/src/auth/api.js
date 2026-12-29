export async function api(path,{method='GET',body}={}){
 const response=await fetch(path,{method,credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})});
 let result;try{result=await response.json()}catch{result={}}
 if(!response.ok){const err=new Error(result.error||'Request failed. Please try again.');err.status=response.status;throw err}return result;
}
