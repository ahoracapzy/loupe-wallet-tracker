# Loupe: rastreador de carteras cripto gratuito con detector de tokens estafa y revisión de aprobaciones

<div align="center">

[English](../../README.md) · **Español** · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md) · [Türkçe](README.tr.md) · [العربية](README.ar.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [فارسی](README.fa.md)

</div>

<p align="center"><img src="../images/loupe-hero.png" alt="Loupe: Panel: todo de un vistazo" width="900"></p>

> Mira lo que realmente hay en cualquier cartera cripto y detecta tokens estafa y aprobaciones peligrosas antes de perder dinero. Solo lectura: sin frase semilla ni cuenta.

**Loupe** es una aplicación de escritorio gratuita y privada para Windows que te permite vigilar cualquier cartera cripto pública (Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain y Solana). Muestra lo que contiene la cartera, avisa de tokens estafa (honeypots, tokens falsos, casi sin liquidez), lista las aprobaciones de tokens que podrían permitir a un estafador vaciarla y revisa una dirección en una base pública de estafas denunciadas antes de enviar dinero. Es un **rastreador de carteras de solo lectura**: solo pegas una dirección pública, así que no hay frase semilla, ni clave privada, ni botón de «conectar cartera».

## Por qué Loupe

- **Solo lectura y privado.** Sin frase semilla, sin clave privada, sin cuenta. Tu lista de carteras se queda en tu ordenador.
- **Protección contra estafas integrada.** Revisión de tokens, de aprobaciones (allowances) y de direcciones de estafa, explicadas en lenguaje claro.
- **Pensado para vigilar carteras.** Sigue a ballenas, amigos, tus propias carteras o direcciones sospechosas y recibe alertas de escritorio cuando algo cambia.
- **Gratis, sin anuncios, en 10 idiomas.** La app se actualiza sola desde su propio servidor.

## Funciones

- Vigila cualquier cartera en Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain y Solana: valor total, cada token y su peso en la cartera.
- Revisión de estafas y riesgos de cada token: honeypots, tokens que no se pueden vender, impuestos altos, liquidez muy baja, pools recién creados, poderes peligrosos del contrato.
- **Revisión de aprobaciones:** ve qué apps pueden gastar los tokens de una cartera, con las arriesgadas e ilimitadas primero y un enlace directo a Revoke.cash.
- **Revisión de direcciones antes de enviar dinero:** consulta una base pública de direcciones de estafa denunciadas (phishing, robo, honeypots, mezcladores, sanciones).
- **Verificador de tokens:** pega la dirección de cualquier contrato de token y obtén un informe de seguridad antes de comprar.
- Actividad y alertas de escritorio para compras, ventas, grandes movimientos y nuevos tokens arriesgados, con icono en la bandeja para seguir vigilando en segundo plano.
- **Modo privacidad:** difumina todos los importes con un clic (Ctrl+Mayús+H) para compartir pantalla.
- **Bloqueo de la app:** PIN opcional, bloqueo automático por inactividad y botón Bloquear ahora.
- Importa listas de carteras desde CSV o texto, exporta tu lista o las posiciones de una cartera a CSV, y guarda o restaura una copia de seguridad.
- Tema oscuro y claro, soporte de escritura de derecha a izquierda y 10 idiomas: English, Español, Français, Deutsch, Português, Русский, Türkçe, العربية, 简体中文, 日本語.
- Actualizaciones dentro de la app desde nuestro propio servidor, comprobadas con una firma digital.

## Recorrido con capturas

Todas las pantallas de la app, con marcadores numerados. Las capturas usan carteras y saldos de ejemplo inventados, tomadas en la versión de vista previa.

### 1. Empieza en segundos

![Empieza en segundos - Loupe](../images/loupe-empty-watchlist-example-wallets.png)

1. Añade una dirección de cartera
2. Carga dos carteras de ejemplo para ver Loupe en acción
3. Importa una lista entera de una vez

### 2. Panel: todo de un vistazo

![Panel: todo de un vistazo - Loupe](../images/loupe-crypto-portfolio-dashboard.png)

1. Valor total de todas las carteras que sigues
2. Cambio en los últimos 7 días
3. Cuántos tokens arriesgados se han encontrado
4. Cambia el rango de tiempo del gráfico
5. Tus mayores posiciones en todas las carteras
6. Últimas compras, ventas y nuevos riesgos
7. Botón de privacidad: difumina los importes
8. Menú: Panel, Lista de seguimiento, Actividad, Verificador

### 3. Lista de seguimiento: todas tus carteras

![Lista de seguimiento: todas tus carteras - Loupe](../images/loupe-wallet-watchlist.png)

1. Exporta la lista a un archivo CSV
2. Importa una lista de direcciones
3. Actualiza todas las carteras ahora
4. Añade una nueva dirección
5. Tarjeta de cartera: haz clic para ver detalles
6. Número de tokens arriesgados de esa cartera

### 4. Añadir una cartera

![Añadir una cartera - Loupe](../images/loupe-add-wallet-address.png)

1. Pega una dirección pública (tipo Ethereum 0x… o Solana)
2. Ponle un nombre (opcional)
3. Empieza a seguirla: sin conexión ni firma

### 5. Importar muchas carteras a la vez

![Importar muchas carteras a la vez - Loupe](../images/loupe-import-wallet-addresses-csv.png)

1. Pega una dirección por línea, con nombre opcional
2. O elige un archivo CSV o de texto
3. Muestra cuántas direcciones válidas se encontraron
4. Añádelas todas con un clic

### 6. Detalle de la cartera: lo que realmente contiene

![Detalle de la cartera: lo que realmente contiene - Loupe](../images/loupe-wallet-holdings-scam-token-warnings.png)

1. Volver a la lista
2. Valor total de la cartera
3. Número de tokens arriesgados
4. Exporta las posiciones a CSV
5. Veredicto de seguridad de cada token (Parece seguro, Precaución, Peligro)
6. Liquidez: cuánto dinero respalda al token en los pools

### 7. Aprobaciones: quién puede gastar los tokens de esta cartera

![Aprobaciones: quién puede gastar los tokens de esta cartera - Loupe](../images/loupe-token-approvals-checker-revoke.png)

1. Elige la red
2. Revisar aprobaciones
3. Las aprobaciones arriesgadas aparecen primero
4. Motivo en lenguaje claro por el que parece arriesgada
5. Las aprobaciones que parecen normales quedan plegadas
6. Abre Revoke.cash para quitar una aprobación con tu propia cartera
7. Qué son las aprobaciones, en una frase

### 8. Verificador de tokens: ¿es una estafa?

![Verificador de tokens: ¿es una estafa? - Loupe](../images/loupe-token-safety-checker-honeypot.png)

1. Elige la red
2. Pega la dirección del contrato del token
3. Ejecuta la revisión
4. Cambia al verificador de direcciones
5. Impuestos y datos clave (un 99 % de impuesto de venta casi impide vender)
6. Hallazgos en lenguaje claro

### 9. Verificador de direcciones: ¿es seguro enviar dinero ahí?

![Verificador de direcciones: ¿es seguro enviar dinero ahí? - Loupe](../images/loupe-scam-address-checker.png)

1. Abre la pestaña Dirección
2. Pega la dirección a la que quieres enviar dinero
3. Ejecuta la revisión
4. El veredicto de una base pública de estafas
5. Por qué fue denunciada

### 10. Actividad: qué ha cambiado

![Actividad: qué ha cambiado - Loupe](../images/loupe-wallet-activity-feed.png)

1. Filtro: todo, compras, ventas o riesgos
2. Muestra una cartera o todas
3. Apareció un nuevo token arriesgado
4. Estimado a partir de los cambios de saldo entre actualizaciones

### 11. Ajustes: idioma, datos y alertas

![Ajustes: idioma, datos y alertas - Loupe](../images/loupe-settings-alerts-data-sources.png)

1. Idioma (10 disponibles)
2. Tema oscuro o claro
3. Prueba la conexión con los servidores de datos
4. Cada cuánto se releen las carteras en segundo plano
5. Notificaciones de escritorio
6. Seguir en la bandeja para que las alertas funcionen

### 12. Bloqueo, copia de seguridad y actualizaciones

![Bloqueo, copia de seguridad y actualizaciones - Loupe](../images/loupe-app-lock-backup-updates.png)

1. Bloquear la app automáticamente tras un rato de inactividad
2. Quitar el bloqueo
3. Guardar un archivo de copia de seguridad
4. Restaurar desde una copia de seguridad
5. Buscar actualizaciones ahora
6. Buscar actualizaciones automáticamente

### 13. Bloqueo con PIN

![Bloqueo con PIN - Loupe](../images/loupe-pin-lock-screen.png)

1. Introduce tu PIN
2. Desbloquear

### 14. Modo privacidad: ocultar saldos

![Modo privacidad: ocultar saldos - Loupe](../images/loupe-privacy-mode-hide-balances.png)

1. Ocultar o mostrar importes (Ctrl+Mayús+H)
2. Los importes aparecen difuminados
3. Bloquear ahora (si hay PIN)
4. Las posiciones también se difuminan

### 15. Actualizaciones desde la propia app

![Actualizaciones desde la propia app - Loupe](../images/loupe-in-app-update-bar.png)

1. Instalar la nueva versión (comprobada con una firma)
2. Posponer

### 16. 10 idiomas, escritura de derecha a izquierda, tema claro y oscuro

Árabe (de derecha a izquierda), japonés, alemán y el tema claro. También disponibles: English, Español, Français, Português, Русский, Türkçe y 简体中文.

<p align="center"><img src="../images/loupe-arabic-rtl-dashboard.png" alt="Loupe Arabic" width="48%"> <img src="../images/loupe-japanese-dashboard.png" alt="Loupe 日本語" width="48%"> <img src="../images/loupe-german-dashboard.png" alt="Loupe Deutsch" width="48%"> <img src="../images/loupe-light-theme-dashboard.png" alt="Loupe Light" width="48%"></p>

## Descarga e instalación

1. Abre la [última versión](https://github.com/loupebyte/loupe-wallet-tracker/releases/latest) y descarga el instalador de Windows (el archivo que termina en `-setup.exe`).
2. Ejecútalo. Como la app es nueva y aún no está firmada por un editor, Windows puede mostrar «Windows protegió su PC»: elige **Más información** y luego **Ejecutar de todos modos**.
3. Abre Loupe, pulsa **Añadir dirección** (o **Probar con carteras de ejemplo**) y pega una dirección pública.
4. Las versiones nuevas llegan dentro de la app: aparece una barra arriba, pulsa **Actualizar ahora**.

Windows es la versión que se compila oficialmente. macOS y Linux pueden compilarse desde el código fuente (ver abajo).

## Privacidad y seguridad

- Loupe no tiene cuenta, anuncios ni seguimiento.
- Nunca pide frase semilla ni clave privada y no puede mover dinero.
- Las direcciones que sigues solo se envían a los servicios públicos de datos necesarios para leerlas (el servidor de Loupe, Blockscout, DexScreener, GoPlus, RugCheck y Solana RPC). El servidor de Loupe no guarda registros de direcciones.
- Tu lista de carteras, ajustes y PIN (guardado codificado) se quedan en tu ordenador. Las claves API nunca van en las copias de seguridad.
- Las actualizaciones se descargan de nuestro propio servidor y solo se instalan si la firma digital coincide.

## Preguntas frecuentes

### ¿Qué es Loupe?

Loupe es un rastreador de carteras cripto gratuito, de solo lectura, y detector de estafas para Windows. Pegas direcciones públicas y muestra saldos, tokens arriesgados, aprobaciones de tokens y actividad. Nunca necesita tu frase semilla.

### ¿Cómo compruebo si un token cripto es una estafa?

Abre **Verificador de tokens**, elige la red, pega la dirección del contrato del token y pulsa **Comprobar**. Loupe busca honeypots, impuestos de compra o venta muy altos, liquidez minúscula, pools recién creados, propietarios ocultos y otras señales de alerta, y explica cada hallazgo en lenguaje claro.

### ¿Cómo veo qué apps pueden gastar mis tokens (aprobaciones de tokens)?

Abre la cartera en tu lista y usa la tarjeta **Aprobaciones**. Loupe lista las apps autorizadas a mover los tokens, con las arriesgadas e ilimitadas primero. Para quitar una, usa el enlace a Revoke.cash con tu propia cartera, porque Loupe solo puede leer.

### ¿Cómo compruebo si una dirección es segura antes de enviar cripto?

Abre **Verificador de tokens**, cambia a la pestaña **Dirección**, pega la dirección y pulsa **Revisar dirección**. Loupe consulta una base pública de direcciones de estafa denunciadas. No aparecer en la lista no demuestra que sea segura.

### ¿Puedo seguir una cartera sin conectarla ni compartir la frase semilla?

Sí. Loupe solo observa: necesita únicamente la dirección pública, que cualquiera puede consultar en un explorador de bloques.

### ¿Qué redes admite?

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain y Solana. Dependen de servicios públicos gratuitos, así que una red puede ir lenta o no estar disponible. En ese caso Loupe indica «Algunos datos no se pudieron cargar» en lugar de mostrar un total falso.

### ¿Loupe es gratis? ¿Tiene anuncios?

Es gratis y no tiene anuncios. El código fuente es público en este repositorio.

### ¿Es seguro pegar mi dirección de cartera en la app?

Las direcciones son públicas en las cadenas de bloques. Loupe solo las envía a los servicios de datos mencionados para leer los saldos, y el servidor de Loupe no guarda registros. Si te importa mucho la privacidad, usa una VPN.

## Redes compatibles

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain, Solana.

## Nota importante

Los resultados de seguridad proceden de comprobaciones automáticas y bases públicas (GoPlus, DexScreener, RugCheck, Blockscout). Pueden equivocarse o llegar tarde y no son asesoramiento financiero. Investiga siempre por tu cuenta.

## Ejecutarlo desde el código fuente

Necesitas [Node.js](https://nodejs.org) 20 o superior, [Rust](https://www.rust-lang.org/tools/install) y un compilador de C++ (en Windows: Visual Studio Build Tools).

```bash
npm install
npm run check        # types, lint and all automatic tests
npm run tauri dev    # opens the app in development mode
npm run tauri build  # builds the installer
```

Más: [docs/UPDATES.md](../UPDATES.md) explica las versiones y las actualizaciones desde tu propio servidor, y [docs/SERVER.md](../SERVER.md) el servidor de datos opcional de solo lectura.
