export function csvCell(value) {
 let text=String(value??'');
 if (/^[\s\uFEFF]*[=+\-@]/u.test(text)||/^[\t\r\n]/u.test(text))text="'"+text;
 return '"'+text.replaceAll('"','""')+'"';
}
export function csv(rows) {
 return rows.map(row=>row.map(csvCell).join(',')).join('\r\n');
}
export function download(filename,data,type='text/plain') {
 const url=URL.createObjectURL(new Blob([data],{type}));
 const link=document.createElement('a');
 link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
