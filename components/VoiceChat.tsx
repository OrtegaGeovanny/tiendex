'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Mic, MicOff, Loader2, MessageSquare } from 'lucide-react'
import { Button } from './ui/button'
import { searchProductsByName } from '@/lib/firebase/products'
import { useAuth } from '@/lib/contexts/AuthContext'

interface VoiceChatProps {
  storeId?: string
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string
  message?: string
}

interface Message {
  id: string
  text: string
  type: 'user' | 'assistant'
  timestamp: Date
  products?: any[]
}

export function VoiceChat({ storeId }: VoiceChatProps) {
  const { user } = useAuth()
  const effectiveStoreId = storeId || user?.uid
  const [isListening, setIsListening] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [transcript, setTranscript] = useState('')
  const recognitionRef = useRef<any>(null)
  const synthRef = useRef<SpeechSynthesis | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const speak = useCallback((text: string) => {
    if (!synthRef.current) return

    synthRef.current.cancel()
    setIsSpeaking(true)

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'es-ES'
    utterance.rate = 1
    utterance.pitch = 1

    utterance.onend = () => {
      setIsSpeaking(false)
    }

    utterance.onerror = () => {
      setIsSpeaking(false)
    }

    synthRef.current.speak(utterance)
  }, [])

  const extractSearchTerms = useCallback((text: string): string[] => {
    const words = text.toLowerCase().split(/\s+/)
    const stopWords = [
      'el',
      'la',
      'los',
      'las',
      'un',
      'una',
      'unos',
      'unas',
      'de',
      'del',
      'en',
      'por',
      'para',
      'con',
      'sin',
      'sobre',
      'entre',
      'hasta',
      'desde',
      'que',
      'cual',
      'cuales',
      'como',
      'donde',
      'cuando',
      'quien',
      'quienes',
      'cuanto',
      'cuantos',
      'muy',
      'mucho',
      'poco',
      'todo',
      'todos',
      'nada',
      'algun',
      'alguno',
      'algunos',
      'alguna',
      'algunas',
      'este',
      'esta',
      'esto',
      'estos',
      'estas',
      'ese',
      'esa',
      'eso',
      'esos',
      'esas',
      'aquel',
      'aquella',
      'aquello',
      'aquellos',
      'aquellas',
      'mi',
      'mis',
      'tu',
      'tus',
      'su',
      'sus',
      'nuestro',
      'nuestra',
      'nuestros',
      'nuestras',
      'vuestro',
      'vuestra',
      'vuestros',
      'vuestras',
    ]

    return words.filter(word => word.length > 2 && !stopWords.includes(word))
  }, [])

  const generateResponse = useCallback(
    (query: string, products: any[]): string => {
      if (products.length === 0) {
        return `No encontré ningún producto para "${query}". ¿Puedes ser más específico o buscar otro producto?`
      }

      if (products.length === 1) {
        const p = products[0]
        return `Encontré ${p.name}. Precio: ${p.price} pesos. Stock disponible: ${p.stockQuantity} ${p.unit || 'unidades'}.`
      }

      const topProducts = products.slice(0, 3)
      const productNames = topProducts
        .map((p, i) => `${i + 1}. ${p.name} - ${p.price} pesos`)
        .join(', ')

      if (products.length > 3) {
        return `Encontré ${products.length} productos. Los más relevantes son: ${productNames}. ¿Te gustaría más información sobre alguno?`
      }

      return `Encontré ${products.length} productos: ${productNames}. ¿Te gustaría más información sobre alguno?`
    },
    []
  )

  const handleUserMessage = useCallback(
    async (text: string) => {
      setIsProcessing(true)
      setTranscript('')

      const userMessage: Message = {
        id: Date.now().toString(),
        text: text,
        type: 'user',
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, userMessage])

      try {
        if (!effectiveStoreId) {
          throw new Error(
            'No se puede buscar productos: ID de tienda no disponible'
          )
        }

        console.log('Buscando productos para:', text)
        const searchTerms = extractSearchTerms(text)
        console.log('Términos extraídos:', searchTerms)
        let products: any[] = []

        if (searchTerms.length > 0) {
          const allProducts = await Promise.all(
            searchTerms.map(term =>
              searchProductsByName(effectiveStoreId, term)
            )
          )
          products = allProducts.flat()
        } else {
          products = await searchProductsByName(effectiveStoreId, text)
        }

        console.log('Productos encontrados:', products.length, products)

        const responseText = generateResponse(text, products)

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: responseText,
          type: 'assistant',
          timestamp: new Date(),
          products: products,
        }
        setMessages(prev => [...prev, assistantMessage])

        speak(responseText)
      } catch (error) {
        console.error('Error al buscar productos:', error)
        const errorMessage =
          error instanceof Error
            ? error.message
            : 'Lo siento, no pude procesar tu solicitud. Por favor, intenta de nuevo.'

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: errorMessage,
          type: 'assistant',
          timestamp: new Date(),
        }
        setMessages(prev => [...prev, assistantMessage])

        speak(errorMessage)
      } finally {
        setIsProcessing(false)
      }
    },
    [effectiveStoreId, extractSearchTerms, generateResponse, speak]
  )

  useEffect(() => {
    if (typeof window !== 'undefined') {
      synthRef.current = window.speechSynthesis

      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition

      console.log('SpeechRecognition available:', !!SpeechRecognition)

      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition()
        recognitionRef.current.continuous = true
        recognitionRef.current.interimResults = true
        recognitionRef.current.lang = 'es-ES'

        recognitionRef.current.onstart = () => {
          console.log('Speech recognition started')
        }

        recognitionRef.current.onresult = (event: any) => {
          console.log('onresult called', event)
          const last = event.results.length - 1
          const currentTranscript = event.results[last][0].transcript
          console.log(
            'Transcript:',
            currentTranscript,
            'Is final:',
            event.results[last].isFinal
          )
          setTranscript(currentTranscript)

          if (event.results[last].isFinal) {
            handleUserMessage(currentTranscript)
          }
        }

        recognitionRef.current.onerror = (
          event: SpeechRecognitionErrorEvent
        ) => {
          console.error('Speech recognition error:', event.error, event.message)
          setIsListening(false)
          setIsProcessing(false)
        }

        recognitionRef.current.onend = () => {
          console.log('Speech recognition ended')
          setIsListening(false)
        }
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      if (synthRef.current) {
        synthRef.current.cancel()
      }
    }
  }, [handleUserMessage])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const startListening = () => {
    if (recognitionRef.current) {
      setTranscript('')
      setIsListening(true)
      recognitionRef.current.start()
    }
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
    }
  }

  const clearMessages = () => {
    setMessages([])
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-4">
      {messages.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 max-w-md w-full max-h-96 overflow-y-auto">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              Chat por Voz
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearMessages}
              className="text-xs"
            >
              Limpiar
            </Button>
          </div>
          <div className="space-y-3">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.type === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-3 py-2 ${
                    msg.type === 'user'
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
                  }`}
                >
                  <p className="text-sm">{msg.text}</p>
                  {msg.products && msg.products.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-white/20">
                      <p className="text-xs opacity-75">
                        {msg.products.length} producto
                        {msg.products.length !== 1 ? 's' : ''} encontrado
                        {msg.products.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {transcript && (
              <div className="flex justify-end">
                <div className="bg-blue-100 dark:bg-blue-900 text-gray-900 dark:text-white rounded-lg px-3 py-2">
                  <p className="text-sm italic">{transcript}</p>
                </div>
              </div>
            )}
            {(isProcessing || isSpeaking) && (
              <div className="flex justify-start">
                <div className="bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-2">
                  <p className="text-sm flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isSpeaking ? 'Hablando...' : 'Procesando...'}
                  </p>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>
      )}

      <div className="flex gap-2">
        {isListening && (
          <Button
            variant="destructive"
            size="icon"
            onClick={stopListening}
            className="h-14 w-14 rounded-full shadow-lg"
          >
            <MicOff className="w-6 h-6" />
          </Button>
        )}
        {!isListening && (
          <Button
            variant={isProcessing ? 'secondary' : 'default'}
            size="icon"
            onClick={startListening}
            disabled={isProcessing || isSpeaking}
            className={`h-14 w-14 rounded-full shadow-lg ${
              isListening ? 'bg-red-500 hover:bg-red-600' : ''
            }`}
          >
            {isProcessing ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : isSpeaking ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Mic className="w-6 h-6" />
            )}
          </Button>
        )}
      </div>
    </div>
  )
}
