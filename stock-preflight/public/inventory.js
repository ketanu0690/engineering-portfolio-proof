/* CSV import and reconciliation for Stock Preflight. */
const Stock = (() => {
  const aliases = {
    sku: ['sku','productsku','itemcode','productcode','code'],
    name: ['name','product','productname','title','item','itemname'],
    stock: ['stock','quantity','qty','onhand','onhandqty','available','inventory'],
    price: ['price','unitprice','sellingprice','priceinr','mrp'],
  };
  const columns = ['sku','name','stock','price'];
  const fields = {sku:'SKU',name:'Product',stock:'Stock',price:'Price'};
  const samples = [
    {name:'shop-count.csv',text:'Item Code,Product Name,Qty,Unit Price\r\nIKAT-01,"Indigo tote, large",18,₹699\r\nTOTE-04,Market tote,-6,449.00\r\nSCARF-02,Printed scarf,12,\r\nBAG-02,Cotton pouch,22,299\r\n'},
    {name:'supplier-sheet.csv',text:'SKU,Title,On Hand,Price INR\n ikat-01 ,"Indigo tote, large",81,699\n'},
  ];

  function records(csv) {
    const text = csv.replace(/^\uFEFF/,'');
    const result = [];
    let row = [], field = '', line = 1, origin = 1, phase = 'open';
    function record() {
      row.push(field);
      if (row.some(value => value.trim().length)) result.push({line:origin,cells:row});
      row = [];
      field = '';
      phase = 'open';
    }
    for (let i = 0; i < text.length; i++) {
      const ch = text[i], next = text[i+1];
      if (phase === 'quoted') {
        if (ch === '"' && next === '"') { field += '"'; i++; }
        else if (ch === '"') phase = 'closed';
        else if (ch === '\r' || ch === '\n') {
          if (ch === '\r' && next === '\n') i++;
          field += '\n';
          line++;
        } else field += ch;
        continue;
      }
      if (ch === ',') {
        row.push(field);
        field = '';
        phase = 'open';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && next === '\n') i++;
        record();
        origin = ++line;
      } else if (ch === '"' && phase === 'open' && !field) phase = 'quoted';
      else if (phase === 'closed' || ch === '"') throw new Error('Unexpected character after or inside a quoted field on line '+line+'.');
      else field += ch;
    }
    if (phase === 'quoted') throw new Error('Unclosed quoted field starting on line '+origin+'.');
    if (row.length || field.length || phase === 'closed') record();
    return result;
  }

  function pricePaise(value) {
    const amount = value.trim().replace(/^(?:₹|INR\s*)\s*/i,'');
    if (!/^(?:\d{1,8}|[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d?(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/.test(amount)) return null;
    const [whole,decimal=''] = amount.replace(/,/g,'').split('.');
    const paise = Number(whole)*100 + Number(decimal.padEnd(2,'0'));
    return paise>0 && paise<=9999999999 ? paise : null;
  }

  function validation(field,value) {
    const trimmed=value.trim();
    if (field==='sku') return /^[A-Za-z0-9][A-Za-z0-9._/-]{0,63}$/.test(trimmed) ? '' : 'Enter a SKU with up to 64 letters, numbers, or SKU punctuation.';
    if (field==='name') return trimmed && trimmed.length<=200 ? '' : 'Enter a product name of up to 200 characters.';
    if (field==='stock') return /^\d{1,8}$/.test(trimmed) ? '' : 'Use a whole stock count of zero or more.';
    return pricePaise(trimmed)!==null ? '' : 'Enter a positive INR price with up to two decimal places.';
  }

  function fromFile(name,csv,firstId) {
    const [header,...rows]=records(csv);
    if (!header || !rows.length) throw new Error('Add a header and at least one product row.');
    const normal=header.cells.map(cell=>cell.toLowerCase().replace(/[^a-z0-9]/g,''));
    const positions={};
    for (const key of columns) {
      const matches=normal.map((h,i)=>aliases[key].includes(h)?i:-1).filter(i=>i>=0);
      if (matches.length!==1) throw new Error((matches.length?'Multiple columns match ':'Missing column for ')+fields[key]+'.');
      positions[key]=matches[0];
    }
    return rows.map(({line,cells},index)=>{
      if (cells.length!==header.cells.length) throw new Error('Line '+line+' has '+cells.length+' columns. Expected '+header.cells.length+'.');
      const data=Object.fromEntries(columns.map(key=>[key,cells[positions[key]].trim()]));
      return {id:firstId+index,file:name,line,data,dropped:false};
    });
  }

  function issues(rows) {
    const bySku=new Map();
    const output=[];
    for (const row of rows) {
      if (row.dropped) continue;
      if (!validation('sku',row.data.sku)) {
        const key=row.data.sku.toUpperCase();
        if (!bySku.has(key)) bySku.set(key,[]);
        bySku.get(key).push(row);
      }
      for (const field of columns) {
        const message=validation(field,row.data[field]);
        if (message) output.push({kind:'field',row,field,message});
      }
    }
    const conflicts=[...bySku].filter(([,matches])=>matches.length>1)
      .map(([sku,matches])=>({kind:'duplicate',sku,rows:matches}));
    return [...conflicts,...output];
  }

  function location(row) {return row.file+' · line '+row.line;}
  function fix(row,field,value,log) {
    const issue=validation(field,value);
    if (issue) throw new Error(issue);
    log.push([row.file,row.line,row.data.sku,fields[field],row.data[field],value.trim(),'Edited']);
    row.data[field]=value.trim();
  }
  function keep(matches,id,log) {
    const selected=matches.find(row=>row.id===id);
    if (!selected) throw new Error('Choose a source row to keep.');
    for (const row of matches) {
      if (row!==selected) {
        log.push([row.file,row.line,row.data.sku,'Duplicate SKU',row.data.stock,selected.data.stock,'Excluded · kept '+location(selected)]);
        row.dropped=true;
      }
    }
  }
  function cell(value) {
    const raw=String(value);
    const safe=/^[\t\r\n]|^\s*[=+@-]/.test(raw)&&!/^-[0-9]+(?:\.\d+)?$/.test(raw)?"'"+raw:raw;
    return '"'+safe.replace(/"/g,'""')+'"';
  }
  function csv(data) {return data.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';}
  function cleaned(rows) {
    if (issues(rows).length) throw new Error('Resolve every issue before exporting.');
    const live=rows.filter(row=>!row.dropped);
    if (!live.length) throw new Error('Import at least one product first.');
    return csv([['sku','name','stock','price_inr'],...live.map(({data:d})=>[d.sku.toUpperCase(),d.name,Number(d.stock),(pricePaise(d.price)/100).toFixed(2)])]);
  }
  function changelog(log) {
    return csv([['source_file','source_line','sku','field','before','after','decision'],...log]);
  }
  return {samples,fields,records,fromFile,issues,fix,keep,location,cleaned,changelog};
})();
if (typeof module !== 'undefined') module.exports = Stock;
