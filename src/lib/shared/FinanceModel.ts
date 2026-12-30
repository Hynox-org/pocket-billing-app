// @ts-nocheck
export const inventoryBusinessTypes=['Retail shops','Grocery stores','Boutiques & clothing','Electronics & mobile','Wholesale businesses'];
export const commercialSections=type=>inventoryBusinessTypes.includes(type)?[...(['Wholesale businesses','Electronics & mobile'].includes(type)?['quotes']:[]),'suppliers','returns']:[];
export const expenseCategories=['Cost of goods / services sold','Rent','Staff wages','Utilities','Marketing','Maintenance','Other'];
export function financialSummary(orders,expenses){
 const sum=(xs,key)=>xs.reduce((n,x)=>n+(Number.isSafeInteger(x[key])?x[key]:0),0);
 const billed=sum(orders,'total'),tax=sum(orders,'tax'),collected=sum(orders.filter(o=>o.status==='Paid'),'total'),pending=sum(orders.filter(o=>o.status==='Pending'),'total'),net=billed-tax;
 const expense=sum(expenses,'amount'),cogs=sum(expenses.filter(e=>e.category===expenseCategories[0]),'amount');
 return {billed,tax,collected,pending,net,expense,cogs,otherExpenses:expense-cogs,estimatedProfit:net-expense,completeCostCoverage:false};
}
