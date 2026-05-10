# Prompts iniciales — Ejercicio backend (kanban candidatos) — GDH

Modelo asistente: Claude Opus 4.7 (1M context) vía Claude Code.
Alumno: Diego G.H. (germandh92). Iniciales: **GDH**.
Convenciones usadas: carpeta `AI4Devs-backend-GDH`, rama `backend-GDH`, PR dentro del propio fork.

A continuación se recoge una transcripción **editada** de los prompts más relevantes
de la sesión, agrupados por fase. Se omiten respuestas largas, comandos de listado y
ruido de exploración — el objetivo es que el documento sea útil para reproducir el
razonamiento que llevó a la implementación final.

---

## 1. Prompt inicial (enunciado del ejercicio)

> En este ejercicio vamos a trabajar algunos endpoints clave de LTI que nos permitirán
> manipular la lista de candidatos de una aplicación en una interfaz tipo kanban.
>
> **GET /positions/:id/candidates** — recoge todos los candidatos en proceso para una
> determinada posición. Debe proporcionar:
>   - Nombre completo del candidato (tabla `candidate`).
>   - `current_interview_step`: fase del proceso (tabla `application`).
>   - Puntuación media del candidato (media de `score` por cada `interview`).
>
> **PUT /candidates/:id/stage** — actualiza la etapa del candidato movido.
>
> Entrega:
> - Cambios bajo `/backend`.
> - Fichero `prompts-iniciales.md` (en mi caso `prompts-GDH.md`) en la carpeta `prompts`.
> - PR dentro del fork desde rama `backend-iniciales` (en mi caso `backend-GDH`).

---

## 2. Alineación y plan (antes de tocar código)

Le pedí al asistente que **no implementara directamente** y propusiera un plan que pudiera
revisar. La política de trabajo que usamos en estas entregas es "plan + alineación +
review antes de push".

> Prompt: "Propón un plan paso a paso con la arquitectura del repo base (capas
> routes → controllers → services → modelos), nombre de ficheros nuevos y modificados,
> y decisiones de diseño que necesiten alineación conmigo antes de implementar."

Decisiones que se consensuaron en este paso:

1. **`PUT /candidates/:id/stage`** — `:id` representa el `candidateId`. El body lleva
   `{ applicationId, currentInterviewStep }`. Justificación: un candidato puede tener
   varias `Application` (distintas posiciones), por lo que sin `applicationId` no
   podríamos decidir cuál mover. Esto encaja con un flujo kanban donde el frontend
   ya conoce la `Application` seleccionada.
2. **Validación FK** del nuevo `interviewStep` se hace explícitamente en el servicio
   (404/400 antes de llamar a Prisma) para evitar devolver un 500 con error `P2003`.
3. **`averageScore`** se devuelve `null` cuando no hay entrevistas con `score`,
   en lugar de `0`, para no inducir a error al frontend.
4. **Patrón nuevo router `/positions`**: se crea `routes/positionRoutes.ts`,
   `controllers/positionController.ts`, `services/positionService.ts`, y se monta
   en `index.ts` con `app.use('/positions', positionRoutes)`.
5. Para no romper la convención del repo base (que mezcla modelos active-record con
   acceso directo a `prisma`), las operaciones nuevas usan `prisma` directamente en
   los servicios — es la opción más limpia para joins con `include` y para updates
   parciales.

---

## 3. Prompts de exploración del repo base

> "Lee `schema.prisma`, `index.ts`, `candidateRoutes.ts`, `candidateController.ts` y
> `candidateService.ts` para entender el patrón antes de añadir endpoints. Necesito
> que los ficheros nuevos sigan la misma estructura de capas."

> "Revisa los modelos `Application`, `Position`, `Interview` y `Candidate` para
> identificar las relaciones que voy a necesitar (Position → Application → Candidate,
> Application → Interview con score, Application → InterviewStep)."

Conclusiones útiles para el diseño:

- `Application.currentInterviewStep` es un FK a `InterviewStep.id` (no un string libre).
- `Interview.score` es `Int?` (nullable) — por eso el cálculo de media filtra `null`.
- El `index.ts` registra routers con `app.use('/candidates', candidateRoutes)`; el
  nuevo `positionRoutes` se monta en `app.use('/positions', positionRoutes)`.

---

## 4. Prompts de implementación

### 4.1 GET /positions/:id/candidates

> "Implementa `getCandidatesByPosition(positionId)` en `services/positionService.ts`.
> Verifica primero que la position existe (devuelve `null` si no, para que el controller
> traduzca a 404). Después usa un único `findMany` con `include` para traer candidate,
> interviewStep e interviews. Calcula la media de scores en memoria filtrando los `null`.
> Devuelve un array de `{ applicationId, candidateId, fullName, currentInterviewStep:
> { id, name }, averageScore }`."

> "El controller debe validar que `:id` sea numérico (400), traducir `null` del servicio
> a 404, y manejar errores con 500. Sigue la firma de `getCandidateById` del repo base."

### 4.2 PUT /candidates/:id/stage

> "Implementa `updateCandidateStage(candidateId, { applicationId, currentInterviewStep })`
> en `services/candidateService.ts`. Devuelve errores tipados (no strings) para que el
> controller los mapee a códigos HTTP correctos:
>   - `applicationId` inexistente → 404.
>   - `applicationId` no pertenece al `candidateId` → 400.
>   - `currentInterviewStep` (InterviewStep) no existe → 400.
> Tras las validaciones, `prisma.application.update` con `include` del nuevo step para
> devolver la respuesta enriquecida."

> "El controller valida que `applicationId` y `currentInterviewStep` lleguen como números
> en el body. Si no, 400 con mensaje claro. Detecta los errores tipados del servicio por
> sus campos `status`/`message`."

---

## 5. Prompts de verificación y entrega

> "Antes de hacer commit: `npx tsc --noEmit` para confirmar que no hay errores de tipos.
> Luego (opcional pero hecho en esta sesión) levantar Postgres en puerto 5433 (5432 está
> ocupado en mi máquina), aplicar migraciones, sembrar y probar con curl:
>   - `GET http://localhost:3010/positions/1/candidates`
>   - `PUT http://localhost:3010/candidates/<id>/stage` con body de prueba."

> "Para el smoke test cambia DB_PORT a 5433 en `.env` raíz; modifica `schema.prisma`
> para usar `env(\"DATABASE_URL\")` en lugar de URL hardcodeada; crea `backend/.env`
> equivalente para que Prisma y Express encuentren la variable."

---

## 6. Notas de proceso

- Se siguió el flujo **plan → alineación → implementación → review del diff → smoke
  test → commit + push → PR dentro del fork**. El asistente no hizo `git push` sin
  validación previa.
- La rama de entrega es `backend-GDH` y el PR se abre dentro de
  `germandh92/AI4Devs-backend-202602` (no contra `LIDR-academy/AI4Devs-backend`).
- La carpeta del proyecto en local sigue la convención `AI4Devs-backend-GDH`.
