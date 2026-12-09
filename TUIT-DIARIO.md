# Tuit diario del contador ONU

Cada día a las **8:00 a. m. (hora de Ecuador)** GitHub publica solo, en la cuenta de X conectada, un tuit con los días que faltan del plazo de 180 días de la ONU y el enlace al contador. Cuando venza el plazo (6 de junio de 2027), el tuit dirá que Ecuador ya incumplió y cuántos días de retraso lleva.

Ejemplo de hoy:

> Faltan 179 días para que Ecuador cumpla el dictamen del Comité de Derechos Humanos de la ONU: restituir los derechos políticos de Rafael Correa, devolverle su pensión vitalicia, revisar el caso Sobornos y repararlo integralmente. Mira el contador aquí: https://monicaaleman.github.io/asambleista/#plazo-onu

## Costo (X cobra por cada tuit publicado por la API)

Precios oficiales de X: https://docs.x.com/x-api/getting-started/pricing

- Tuit **con enlace**: USD 0,20 cada uno → unos **USD 6 al mes** (≈ USD 36 por los 180 días).
- Tuit **sin enlace**: USD 0,015 cada uno → unos **USD 0,45 al mes**.

Se paga por adelantado comprando créditos en la consola de X; no hay suscripción mensual. Para publicar sin el enlace, ve a *Settings → Secrets and variables → Actions → pestaña Variables*, crea `X_INCLUIR_ENLACE` con el valor `no`.

## Cómo dejarlo funcionando (una sola vez)

**Nunca pegues las claves en un chat ni en un archivo del repositorio.** Solo van en los "secrets" de GitHub.

### 1. Pedir acceso de desarrollador en X
1. Con la sesión de la cuenta que va a publicar abierta en el navegador, entra a **https://console.x.com**.
2. Acepta el acuerdo de desarrollador y llena el perfil. En el uso, algo como: *"Publicar automáticamente un tuit diario con un contador de días hacia un plazo, desde mi propia cuenta."*
3. Compra créditos (con USD 10 alcanza para más de un mes con enlace).

### 2. Crear la app
1. En la consola toca **New App**. Nombre: por ejemplo *Contador ONU*.
2. En la configuración de autenticación de usuario (*User authentication settings*):
   - **App permissions:** *Read and write* (lectura y escritura).
   - **Type of App:** *Web App, Automated App or Bot*.
   - **Callback URI / Redirect URL:** `https://monicaaleman.github.io/asambleista/conectar-x.html`
   - **Website URL:** `https://monicaaleman.github.io/asambleista/`
3. En **Keys and tokens**, copia el **Client ID** y el **Client Secret** (OAuth 2.0). El secreto se muestra una sola vez.

### 3. Guardar las claves en GitHub
1. Abre https://github.com/monicaaleman/asambleista/settings/secrets/actions
2. **New repository secret** → Name: `X_CLIENT_ID`, Secret: el Client ID → *Add secret*.
3. Otra vez **New repository secret** → Name: `X_CLIENT_SECRET`, Secret: el Client Secret → *Add secret*.

### 4. Conectar la cuenta (con la página ya publicada)
1. Abre https://github.com/monicaaleman/asambleista/actions/workflows/conectar-x.yml y toca **Run workflow** → **Run workflow**.
2. Entra a la ejecución que aparece (círculo amarillo) y abre el paso **"Abre el enlace que aparece aquí"**.
3. Abre ese enlace (con la sesión de X de la cuenta que publica) y toca **Authorize app**.
4. Una página azul dirá **¡Listo!**. En GitHub, el paso dirá *Cuenta conectada: @…*.

### 5. Probar
En https://github.com/monicaaleman/asambleista/actions/workflows/tuit-diario.yml toca **Run workflow**. Con *prueba = si* solo muestra el texto; con *no* lo publica de verdad. Desde ahí se publica solo cada día.

## Si algo falla
- GitHub manda un correo si una ejecución falla. Si el error dice que se perdió la conexión, repite el paso 4.
- GitHub pausa las tareas programadas si el repositorio pasa **60 días sin cambios**: te avisará por correo y se reactiva con un botón (*Enable workflow*) en la pestaña Actions.
- Para detenerlo: pestaña Actions → *Tuit diario del contador ONU* → menú **···** → *Disable workflow*.
