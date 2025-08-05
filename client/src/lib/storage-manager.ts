import { useState, useEffect } from 'react'

const API_KEY_STORAGE_KEY = 'openai_api_key'

export const StorageManager = {
  getApiKey: (): string | null => {
    return localStorage.getItem(API_KEY_STORAGE_KEY)
  },

  setApiKey: (key: string): void => {
    localStorage.setItem(API_KEY_STORAGE_KEY, key)
  },

  removeApiKey: (): void => {
    localStorage.removeItem(API_KEY_STORAGE_KEY)
  },

  getDocuments: (): unknown[] => {
    const docs = localStorage.getItem('documents')
    return docs ? JSON.parse(docs) : []
  },

  setDocuments: (documents: unknown[]): void => {
    localStorage.setItem('documents', JSON.stringify(documents))
  }
}

export const useApiKey = () => {
  const [apiKey, setApiKeyState] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    const key = StorageManager.getApiKey()
    setApiKeyState(key)
    if (!key) {
      setIsModalOpen(true)
    }
  }, [])

  const setApiKey = (key: string) => {
    StorageManager.setApiKey(key)
    setApiKeyState(key)
    setIsModalOpen(false)
  }

  return {
    apiKey,
    isModalOpen,
    setIsModalOpen,
    setApiKey
  }
}