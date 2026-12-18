/**
 * ============================================================================
 * INEGO INDUSTRIAS — Canasta Navideña 2027
 * Google Apps Script Bridge para almacenar fotos en tu Google Drive (5 TB)
 * ============================================================================
 *
 * INSTRUCCIONES DE INSTALACIÓN (2 minutos):
 * 1. Crea una carpeta en tu Google Drive (cuenta de 5 TB), por ejemplo:
 *    "Canasta Navideña - Fotos Entregas".
 * 2. Abre esa carpeta y copia el ID desde la barra de direcciones del navegador:
 *    https://drive.google.com/drive/folders/ESTE_ES_EL_ID_DE_TU_CARPETA
 * 3. Ve a https://script.google.com (iniciado sesión con tu cuenta de 5 TB),
 *    haz clic en "Nuevo proyecto" y pega TODO este código reemplazando Code.gs.
 * 4. Cambia UPLOAD_SECRET por una contraseña larga inventada por ti y pega tu
 *    DEFAULT_FOLDER_ID (o configúralos en Configuración del proyecto -> Propiedades).
 * 5. Haz clic en "Implementar" -> "Nueva implementación":
 *    - Tipo: "Aplicación web"
 *    - Ejecutar como: "Yo" (tu cuenta de 5 TB)
 *    - Quién tiene acceso: "Cualquier persona"
 * 6. Autoriza los permisos cuando Google lo pida y copia la URL de la App Web
 *    (termina en /exec).
 * 7. Agrega estas 3 variables en tu .env local y en Hostinger (Variables de entorno):
 *    - GOOGLE_DRIVE_UPLOAD_URL="https://script.google.com/macros/s/.../exec"
 *    - GOOGLE_DRIVE_UPLOAD_SECRET="el-mismo-secreto-que-pusiste-aqui"
 *    - GOOGLE_DRIVE_FOLDER_ID="el-id-de-tu-carpeta"
 */

var UPLOAD_SECRET = "CAMBIA_ESTE_TOKEN_SECRETO";
var DEFAULT_FOLDER_ID = "PEGA_AQUI_EL_ID_DE_TU_CARPETA";

function getConfig_() {
  var props = PropertiesService.getScriptProperties();
  return {
    secret: props.getProperty("UPLOAD_SECRET") || UPLOAD_SECRET,
    folderId: props.getProperty("DEFAULT_FOLDER_ID") || DEFAULT_FOLDER_ID,
  };
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet() {
  return jsonOut_({
    ok: true,
    service: "inego-canasta-drive-bridge",
    message: "Bridge activo. Usa POST con el secreto configurado.",
  });
}

function doPost(e) {
  try {
    var cfg = getConfig_();
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut_({ ok: false, error: "Solicitud sin contenido JSON." });
    }

    var data = JSON.parse(e.postData.contents);
    if (!cfg.secret || cfg.secret === "CAMBIA_ESTE_TOKEN_SECRETO") {
      return jsonOut_({
        ok: false,
        error: "Configura UPLOAD_SECRET en tu Google Apps Script antes de usar.",
      });
    }
    if (!data.secret || data.secret !== cfg.secret) {
      return jsonOut_({ ok: false, error: "Token secreto inválido." });
    }

    var action = data.action || "upload";
    var folderId = (data.folderId || cfg.folderId || "").trim();

    if (action === "ping") {
      if (!folderId || folderId === "PEGA_AQUI_EL_ID_DE_TU_CARPETA") {
        var rootInfo = DriveApp.getRootFolder().getName();
        return jsonOut_({
          ok: true,
          folderName: rootInfo + " (carpeta raíz — configura DEFAULT_FOLDER_ID)",
        });
      }
      var targetFolder = DriveApp.getFolderById(folderId);
      return jsonOut_({
        ok: true,
        folderName: targetFolder.getName(),
      });
    }

    if (action === "delete") {
      var targetFileId = (data.fileId || "").trim();
      if (!targetFileId) {
        return jsonOut_({ ok: false, error: "Falta fileId para eliminar." });
      }
      var existingFile = DriveApp.getFileById(targetFileId);
      existingFile.setTrashed(true);
      return jsonOut_({ ok: true });
    }

    if (!data.base64Data || !data.mimeType) {
      return jsonOut_({ ok: false, error: "Faltan base64Data o mimeType." });
    }

    var bytes = Utilities.base64Decode(data.base64Data);
    var safeName = (data.fileName || "entrega-" + Date.now() + ".jpg").replace(
      /[^\w.\-]/g,
      "_"
    );
    var blob = Utilities.newBlob(bytes, data.mimeType, safeName);

    var folder =
      folderId && folderId !== "PEGA_AQUI_EL_ID_DE_TU_CARPETA"
        ? DriveApp.getFolderById(folderId)
        : DriveApp.getRootFolder();

    var createdFile = folder.createFile(blob);
    createdFile.setSharing(
      DriveApp.Access.ANYONE_WITH_LINK,
      DriveApp.Permission.VIEW
    );

    return jsonOut_({
      ok: true,
      fileId: createdFile.getId(),
      webViewLink: createdFile.getUrl(),
      name: createdFile.getName(),
    });
  } catch (err) {
    return jsonOut_({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}
