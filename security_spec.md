# Especificación de Seguridad Firestore — Mi Presupuesto Mensual

## 1. Invariantes de Datos
1. **Aislamiento total por cuenta:** Ningún usuario autenticado o anónimo puede leer, listar, crear, modificar o eliminar el perfil (`/users/{userId}`) ni los movimientos (`/users/{userId}/movements/{movementId}`) de otro usuario (`userId != request.auth.uid`).
2. **Integridad de propiedad (`uid`):** Todo documento de perfil y todo movimiento debe contener `uid == request.auth.uid` al crearse y mantenerlo inmutable en actualizaciones.
3. **Existencia de documento padre (Master Gate):** No puede existir un movimiento en `/users/{userId}/movements/{movementId}` sin que exista previamente el documento padre `/users/{userId}` perteneciente al mismo usuario.
4. **Integridad temporal (`request.time`):** `createdAt` debe coincidir exactamente con `request.time` en la creación y permanecer inmutable; `updatedAt` debe coincidir con `request.time` en la creación y en cada actualización del perfil.
5. **Restricciones estrictas de esquema y tamaño:** Todo string debe validar longitud máxima (`maxLength`), los montos (`monthlyBudget`, `amount`) deben ser numéricos y mayores que 0, y las listas/consultas deben validar `resource.data.uid == request.auth.uid` sin usar `get()`/`exists()` en `allow list`.

## 2. "Dirty Dozen" Payloads (12 Cargas Maliciosas que deben ser rechazadas con PERMISSION_DENIED)
1. **Acceso sin autenticación:** Solicitud de lectura/escritura a `/users/userA` sin `request.auth`.
2. **Lectura cruzada entre cuentas (Cross-Account Get):** `userB` intenta leer `/users/userA` o `/users/userA/movements/mov1`.
3. **Listado cruzado (Cross-Account List):** `userB` intenta listar `/users/userA/movements` o `/users`.
4. **Suplantación de identidad (`uid` spoofing):** `userA` intenta crear `/users/userA/movements/mov1` con `uid: "userB"`.
5. **Campo fantasma (Shadow Field / Ghost Field):** `userA` envía `{ ..., isAdmin: true }` o `{ ..., role: "admin" }` al crear o actualizar `/users/userA`.
6. **Presupuesto negativo o cero:** `userA` intenta crear `/users/userA` con `monthlyBudget: 0` o `monthlyBudget: -500000`.
7. **Monto de gasto excesivo o negativo:** `userA` intenta crear un movimiento con `amount: -1000` o `amount: 9999999999`.
8. **Envenenamiento de ID de documento (Path Variable Poisoning):** `userA` intenta crear `/users/userA/movements/bad$id*with!chars` o un ID mayor a 128 caracteres.
9. **Envenenamiento de tamaño de texto (Denial of Wallet):** `userA` envía `description` de 5.000 caracteres o `notes` de 10.000 caracteres.
10. **Falsificación de timestamp (`createdAt`):** `userA` envía un `createdAt` distinto de `request.time`, o intenta modificar `createdAt` en un `update`.
11. **Mutación de campo inmutable (`uid` en update):** `userA` intenta actualizar `/users/userA` cambiando `uid` a `"userB"`.
12. **Categoría o tipo inválido:** `userA` intenta crear un movimiento con `type: "transfer"` o `category: "CryptoInvalida"`.
