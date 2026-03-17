# Chat por Voz - Tiendex

## Descripción

El chat por voz es una funcionalidad que permite a los usuarios interactuar con la base de datos de productos mediante comandos de voz en español. El sistema utiliza la Web Speech API para reconocimiento de voz y síntesis de voz, integrándose con Firebase para buscar productos.

## Funcionalidad

### Flujo de Interacción

1. **Usuario habla** → Web Speech API reconoce el audio
2. **Conversión a texto** → El audio se transforma en texto transcribido
3. **Búsqueda en Firebase** → El texto se procesa y se buscan productos en Firestore
4. **Resultado** → Se generan respuestas en español basadas en los productos encontrados
5. **Respuesta hablada** → SpeechSynthesis convierte el texto de respuesta en audio

### Características

- **Reconocimiento de voz en español**: Configurado con `es-ES` para español de España (funciona bien con español latinoamericano)
- **Búsqueda inteligente de productos**: Filtra palabras vacías (stop words) del español para mejorar la búsqueda
- **Respuestas contextuales**: Adapta la respuesta según la cantidad de productos encontrados
- **Interfaz visual**: Muestra el historial de conversación con mensajes del usuario y del asistente
- **Indicadores de estado**: Muestra cuando está escuchando, procesando o hablando
- **Historial de conversación**: Permite ver las interacciones anteriores y limpiar el historial

## Uso

### Para el Usuario

1. **Habilitar el microfono**: Asegúrate de que el navegador tenga permiso para usar el micrófono
2. **Presionar el botón de micrófono**: Se encuentra en la esquina inferior derecha de la pantalla
3. **Habl ar claramente en español**: Ejemplos de comandos:
   - "Buscar arroz"
   - "¿Qué productos tienes?"
   - "Quiero ver el precio del pan"
   - "¿Cuánto cuesta el azúcar?"
4. **Escuchar la respuesta**: El sistema responderá verbalmente con los resultados de búsqueda
5. **Revisar el historial**: Si presionas el botón del micrófono múltiples veces, verás el historial de conversación

### Para el Desarrollador

#### Integración en Componentes

El componente `VoiceChat` se ha integrado automáticamente en el layout del dashboard:

```tsx
import { VoiceChat } from '@/components/VoiceChat'

// En app/dashboard/layout.tsx
;<VoiceChat />
```

#### Props

```tsx
interface VoiceChatProps {
  storeId?: string // Opcional, usa user.uid por defecto
}
```

#### Funciones Principales

- **`handleUserMessage(text: string)`**: Procesa el texto del usuario y busca productos
- **`extractSearchTerms(text: string)`**: Extrae términos relevantes del texto, filtrando stop words
- **`generateResponse(query: string, products: any[])`**: Genera respuestas en español basadas en resultados
- **`speak(text: string)`**: Convierte texto a voz usando SpeechSynthesis API

## Compatibilidad del Navegador

### Web Speech API

El chat por voz utiliza la Web Speech API, que es soportada por:

- ✅ **Google Chrome**: Soporte completo
- ✅ **Microsoft Edge**: Soporte completo
- ✅ **Safari**: Soporte parcial (puede requerir interacción del usuario primero)
- ✅ **Firefox**: Soporte limitado (requiere configuración adicional)
- ❌ **Internet Explorer**: No soportado

### Requisitos

- Navegador moderno con soporte para Web Speech API
- Permiso de micrófono otorgado
- Conexión a internet para acceso a Firebase

## Configuración Avanzada

### Ajustar el Idioma

Para cambiar el idioma, modifica estas líneas en `components/VoiceChat.tsx`:

```tsx
// Reconocimiento de voz
recognitionRef.current.lang = 'es-ES' // Cambiar a 'en-US', 'fr-FR', etc.

// Síntesis de voz
utterance.lang = 'es-ES' // Cambiar al mismo idioma
```

### Personalizar Stop Words

Para agregar o modificar las palabras vacías en español:

```tsx
const stopWords = [
  'el',
  'la',
  'los',
  'las',
  'un',
  'una',
  'unos',
  'unas',
  // Agrega más palabras según sea necesario
]
```

### Modificar Respuestas

Las respuestas se generan en la función `generateResponse`. Puedes personalizar las respuestas según tus necesidades:

```tsx
if (products.length === 1) {
  const p = products[0]
  return `Encontré ${p.name}. Precio: ${p.price} pesos.` // Personalizar
}
```

## Estructura de Datos

### Mensajes

```tsx
interface Message {
  id: string
  text: string
  type: 'user' | 'assistant'
  timestamp: Date
  products?: any[] // Solo para respuestas del asistente
}
```

### Productos

Los productos se obtienen de Firebase y tienen la estructura:

```tsx
interface Product {
  id: string
  name: string
  price: number
  stockQuantity: number
  unit?: string | null
  createdAt: Timestamp
  updatedAt: Timestamp
}
```

## Solución de Problemas

### El micrófono no funciona

1. Verifica que el navegador tenga permiso para usar el micrófono
2. Asegúrate de que no haya otra aplicación usando el micrófono
3. Intenta en un navegador diferente (Chrome/Edge tienen mejor soporte)

### No se reconocen las palabras

1. Habla más claramente y cerca del micrófono
2. Reduce el ruido de fondo
3. Verifica que el idioma esté configurado correctamente en `es-ES`

### La voz no se escucha

1. Asegúrate de que el navegador tenga soporte para SpeechSynthesis
2. Verifica que el volumen esté activado
3. Intenta actualizar el navegador a la última versión

### No encuentra productos

1. Verifica que el storeId sea correcto (por defecto usa user.uid)
2. Asegúrate de que los productos existan en Firebase
3. Revisa que los nombres de productos estén en mayúsculas (la búsqueda usa mayúsculas)

## Mejoras Futuras

Posibles mejoras para la funcionalidad:

- [ ] Soporte para múltiples idiomas
- [ ] Personalización de la voz (velocidad, tono, género)
- [ ] Búsqueda avanzada con filtros (precio, stock, categoría)
- [ ] Soporte para comandos complejos ("Productos de menos de 100 pesos")
- [ ] Integración con categorías de productos
- [ ] Modo de escucha continua
- [ ] Guardado de historial de conversaciones
- [ ] Feedback visual mejorado (onda de sonido, etc.)

## Archivos Principales

- `components/VoiceChat.tsx` - Componente principal del chat por voz
- `lib/firebase/products.ts` - Funciones de búsqueda de productos
- `app/dashboard/layout.tsx` - Integración del componente en el dashboard

## Dependencias

- `lucide-react` - Iconos (Mic, MicOff, Loader2, MessageSquare)
- `firebase/firestore` - Acceso a la base de datos
- React Hooks (useState, useRef, useEffect, useCallback)
