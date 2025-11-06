import React, { createContext, useContext, useState, useCallback } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }){
  const [toasts, setToasts] = useState([])

  const push = useCallback((type, text) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, type, text }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000)
  }, [])

  const showSuccess = useCallback((text) => push('success', text), [push])
  const showError = useCallback((text) => push('error', text), [push])

  return (
    <ToastContext.Provider value={{ showSuccess, showError }}>
      {children}
      <div style={{position:'fixed', right:24, top:24, zIndex:2000}}>
        {toasts.map(t => (
          <div 
            key={t.id} 
            style={{
              marginBottom:12, 
              padding:'14px 20px', 
              borderRadius:10, 
              color:'#fff', 
              background: t.type === 'success' 
                ? '#10b981' 
                : '#ef4444', 
              boxShadow:'0 10px 15px -3px rgba(0,0,0,0.1),0 4px 6px -4px rgba(0,0,0,0.1)',
              fontWeight:600,
              fontSize:14,
              animation:'slideIn 0.3s ease',
              display:'flex',
              alignItems:'center',
              gap:10,
              minWidth:280
            }}
          >
            <i className={t.type === 'success' ? 'bx bx-check-circle' : 'bx bx-error-circle'} style={{fontSize:20}}></i>
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(){
  return useContext(ToastContext)
}
