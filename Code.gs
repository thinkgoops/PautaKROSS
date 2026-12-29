/**
 * Google Apps Script vinculado a la hoja de cálculo.
 * La primera pestaña de la planilla debe tener los encabezados:
 * ID_EQ | NOM_EQ | ST1 | ST2 | ST3 | ST4 | ST5 | ST6
 *
 * La aplicación consulta y actualiza mediante JSONP (GET), compatible
 * con GitHub Pages sin tener que configurar CORS.
 */
const HEADERS = ["ID_EQ","NOM_EQ","ST1","ST2","ST3","ST4","ST5","ST6"];
const TEAM_COUNT = 12;

function doGet(e) {
  const p = (e && e.parameter) ? e.parameter : {};
  let result;
  try {
    const sheet = getSheet_();
    ensureStructure_(sheet);
    if (p.action === "list") result = {ok:true, teams:readTeams_(sheet)};
    else if (p.action === "update") result = updateTeam_(sheet, p);
    else result = {ok:false, error:"Acción no reconocida."};
  } catch(err) {
    result = {ok:false, error:err.message || String(err)};
  }
  const json = JSON.stringify(result);
  if (p.callback) {
    return ContentService.createTextOutput(p.callback + "(" + json + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("No se encontró la planilla vinculada al proyecto.");
  return ss.getSheets()[0]; // Usa la primera pestaña de la planilla.
}

function ensureStructure_(sheet) {
  const firstRow = sheet.getRange(1,1,1,HEADERS.length).getDisplayValues()[0];
  const matches = HEADERS.every((h,i)=>String(firstRow[i]).trim()===h);
  if (!matches) {
    if (sheet.getLastRow() > 0 && firstRow.some(v=>String(v).trim()!=="")) {
      throw new Error("Los encabezados de la primera fila no coinciden. Deben ser: "+HEADERS.join(", "));
    }
    sheet.getRange(1,1,1,HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
  }
  if (sheet.getLastRow() < TEAM_COUNT + 1) {
    const existing = sheet.getLastRow() > 1 ? sheet.getRange(2,1,sheet.getLastRow()-1,1).getDisplayValues().flat() : [];
    const known = new Set(existing.map(String));
    const rows = [];
    for (let i=1;i<=TEAM_COUNT;i++) {
      const id="EQ"+String(i).padStart(2,"0");
      if (!known.has(id)) rows.push([id,"Equipo "+i,0,0,0,0,0,0]);
    }
    if(rows.length) sheet.getRange(sheet.getLastRow()+1,1,rows.length,HEADERS.length).setValues(rows);
  }
}

function readTeams_(sheet) {
  const last=sheet.getLastRow();
  if(last<2) return [];
  const values=sheet.getRange(2,1,last-1,HEADERS.length).getValues();
  return values.filter(r=>r[0]!=="" && r[0]!==null).map(r=>{
    const obj={};
    HEADERS.forEach((h,i)=>obj[h]=r[i]===null?"":r[i]);
    return obj;
  });
}

function updateTeam_(sheet,p) {
  const id=String(p.id||"").trim();
  const field=String(p.field||"").trim();
  const allowed=["NOM_EQ","ST1","ST2","ST3","ST4","ST5","ST6"];
  if(!id) throw new Error("Falta el código del equipo.");
  if(allowed.indexOf(field)===-1) throw new Error("Campo no permitido.");
  const last=sheet.getLastRow();
  if(last<2) throw new Error("No hay equipos registrados.");
  const ids=sheet.getRange(2,1,last-1,1).getDisplayValues().flat();
  const index=ids.findIndex(v=>String(v).trim()===id);
  if(index===-1) throw new Error("No se encontró el equipo "+id+".");
  let value=p.value;
  if(field==="NOM_EQ") {
    value=String(value||"").trim().slice(0,40);
    if(!value) throw new Error("El nombre no puede quedar vacío.");
  } else {
    value=Number(value);
    if(!Number.isFinite(value)) throw new Error("El puntaje debe ser numérico.");
  }
  const column=HEADERS.indexOf(field)+1;
  sheet.getRange(index+2,column).setValue(value);
  return {ok:true,id:id,field:field,value:value};
}