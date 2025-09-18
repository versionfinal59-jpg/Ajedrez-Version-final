# Guía de Contribución a AjedrezTorns 1.8

¡Gracias por tu interés en contribuir a AjedrezTorns 1.8! Este documento te guiará sobre cómo contribuir de manera efectiva al proyecto.

## 📋 Tabla de Contenidos

- [Código de Conducta](#código-de-conducta)
- [¿Cómo Empezar?](#cómo-empezar)
- [Proceso de Desarrollo](#proceso-de-desarrollo)
- [Convenciones de Código](#convenciones-de-código)
- [Enviando Cambios](#enviando-cambios)
- [Reportando Errores](#reportando-errores)
- [Solicitando Características](#solicitando-características)
- [Revisión de Código](#revisión-de-código)
- [Pruebas](#pruebas)
- [Documentación](#documentación)
- [Preguntas Frecuentes](#preguntas-frecuentes)

## 📜 Código de Conducta

Este proyecto y todos los participantes se rigen por nuestro [Código de Conducta](CODE_OF_CONDUCT.md). Al participar, se espera que respetes este código. Por favor, reporta cualquier comportamiento inaceptable a [correo@ejemplo.com].

## 🚀 ¿Cómo Empezar?

1. **Haz un Fork del Repositorio**
   - Haz clic en el botón "Fork" en la esquina superior derecha de la [página del repositorio](https://github.com/tuusuario/ajedrez-torns).

2. **Clona tu Fork**
   ```bash
   git clone https://github.com/tu-usuario/ajedrez-torns.git
   cd ajedrez-torns
   ```

3. **Configura el Entorno de Desarrollo**
   - Asegúrate de tener Node.js 18+ y npm 9+ instalados
   - Instala las dependencias:
     ```bash
     npm install
     cd backend && npm install
     cd ../frontend && npm install
     cd ..
     ```
   - Configura las variables de entorno (copia `.env.example` a `.env` y actualízalas)

4. **Crea una Rama para tu Característica**
   ```bash
   git checkout -b feature/nombre-de-tu-caracteristica
   ```

## 🛠 Proceso de Desarrollo

1. **Sigue las Guías de Estilo**
   - Usa Prettier y ESLint para formateo de código
   - Sigue las convenciones de nomenclatura establecidas

2. **Escribe Pruebas**
   - Asegúrate de que todas las nuevas características tengan pruebas unitarias
   - Ejecuta las pruebas antes de hacer commit:
     ```bash
     npm test
     ```

3. **Documenta tus Cambios**
   - Actualiza la documentación relevante
   - Incluye ejemplos de uso si es necesario

4. **Haz Commit de tus Cambios**
   ```bash
   git add .
   git commit -m "feat: agrega nueva característica"
   ```
   
   Usa los siguientes prefijos en tus mensajes de commit:
   - `feat:` para nuevas características
   - `fix:` para correcciones de errores
   - `docs:` para cambios en la documentación
   - `style:` para cambios de formato (espacios, comas, etc.)
   - `refactor:` para cambios en el código que no corrigen errores ni agregan características
   - `perf:` para mejoras de rendimiento
   - `test:` para agregar o modificar pruebas
   - `chore:` para tareas de mantenimiento

5. **Haz Push a tu Fork**
   ```bash
   git push origin feature/nombre-de-tu-caracteristica
   ```

6. **Abre un Pull Request**
   - Ve a la [página de Pull Requests](https://github.com/tuusuario/ajedrez-torns/pulls)
   - Haz clic en "New Pull Request"
   - Selecciona tu fork y rama
   - Completa la plantilla de Pull Request
   - Haz clic en "Create Pull Request"

## 🧪 Pruebas

### Ejecutando Pruebas

```bash
# Ejecutar todas las pruebas
npm test

# Ejecutar pruebas del frontend
cd frontend
npm test

# Ejecutar pruebas del backend
cd ../backend
npm test
```

### Cobertura de Código

Asegúrate de que tu código tenga una buena cobertura de pruebas. El objetivo es mantener al menos un 80% de cobertura.

## 📝 Documentación

### Documentación del Código

- Usa JSDoc para documentar funciones y componentes
- Incluye ejemplos de uso cuando sea apropiado
- Mantén la documentación actualizada con los cambios en el código

### Documentación del Proyecto

- Actualiza el archivo README.md con cambios significativos
- Agrega o actualiza la documentación en la carpeta `/docs` si es necesario

## 🐛 Reportando Errores

Si encuentras un error en el proyecto, por favor:

1. Verifica si ya existe un issue abierto para el mismo problema
2. Si no existe, crea un nuevo issue con la plantilla de "Bug Report"
3. Incluye:
   - Pasos para reproducir el error
   - Comportamiento esperado vs. comportamiento actual
   - Capturas de pantalla si es relevante
   - Versión del navegador/sistema operativo

## 💡 Solicitando Características

Si tienes una idea para una nueva característica:

1. Verifica si ya existe un issue similar
2. Crea un nuevo issue con la plantilla de "Feature Request"
3. Describe la característica y por qué sería útil
4. Incluye ejemplos de uso si es posible

## 👀 Revisión de Código

Todas las contribuciones pasan por un proceso de revisión de código. Aquí hay algunas pautas:

- Los revisores revisarán el código para:
  - Corrección
  - Rendimiento
  - Legibilidad
  - Seguridad
  - Cumplimiento de estándares
- Los comentarios de revisión deben ser constructivos y respetuosos
- Los autores deben responder a los comentarios de revisión en un plazo razonable

## ❓ Preguntas Frecuentes

### ¿Cómo puedo empezar a contribuir si soy nuevo en el proyecto?

Revisa los issues etiquetados como `good first issue` o `help wanted` para encontrar tareas adecuadas para principiantes.

### ¿Cómo puedo obtener ayuda si me quedo atascado?

- Revisa la documentación existente
- Busca en los issues cerrados para ver si alguien ya tuvo el mismo problema
- Si aún necesitas ayuda, abre un nuevo issue con la etiqueta `question`

### ¿Con qué frecuencia se fusionan los Pull Requests?

Los mantenedores revisan los PRs regularmente. Los PRs que pasan todas las comprobaciones y tienen aprobación de al menos un mantenedor se fusionan lo antes posible.

### ¿Cómo puedo convertirme en un mantenedor?

Los mantenedores son seleccionados en función de sus contribuciones consistentes al proyecto. Sigue contribuyendo de manera significativa y podrías ser considerado para un rol de mantenedor.

## 🙏 Agradecimientos

¡Gracias a todos los que han contribuido a AjedrezTorns! Tu ayuda es muy apreciada.
