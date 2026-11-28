const opened = new Promise((resolve,reject) => {
  const request = indexedDB.open("petal-journal", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("pots", {keyPath:"id"});
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

export async function plants() {
  const db = await opened;
  return new Promise((resolve,reject) => {
    const request = db.transaction("pots").objectStore("pots").getAll();
    request.onsuccess = () => resolve(request.result.sort((a,b) => a.created - b.created));
    request.onerror = () => reject(request.error);
  });
}

// Read, change and commit the current record in a single transaction across tabs.
export async function change(id, mutate) {
  const db = await opened;
  return new Promise((resolve,reject) => {
    const tx = db.transaction("pots","readwrite");
    const store = tx.objectStore("pots");
    const request = store.get(id);
    let failure;
    request.onsuccess = () => {
      try { const updated = mutate(request.result); if (updated) store.put(updated); }
      catch (err) { failure = err; tx.abort(); }
    };
    tx.oncomplete = resolve;
    tx.onabort = () => reject(failure || tx.error);
    tx.onerror = () => reject(tx.error);
  });
}

// Insert missing plants together. Reading each key inside this transaction
// also protects edits made in another tab after the restore preview.
export async function importMissingPlants(records){
  const db=await opened;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("pots","readwrite"), store=tx.objectStore("pots");
    let added=0;
    for(const record of records){
      const request=store.getKey(record.id);
      request.onsuccess=()=>{
        if(request.result===undefined){store.add(record);added++;}
      };
    }
    tx.oncomplete=()=>resolve(added);
    tx.onabort=()=>reject(tx.error);
  });
}

export async function changeGroup(ids,mutate){
  const db=await opened;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("pots","readwrite"),store=tx.objectStore("pots");
    let failure;
    for(const id of new Set(ids)){
      const req=store.get(id);
      req.onsuccess=()=>{
        try{const updated=mutate(req.result);if(updated)store.put(updated);}
        catch(err){failure=err;tx.abort();}
      };
    }
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(failure||tx.error);
  });
}
