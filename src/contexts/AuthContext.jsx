import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

const AuthContext = createContext({})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [teacher, setTeacher] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        loadTeacherProfile(session.user.id)
      } else {
        setLoading(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      (async () => {
        setUser(session?.user ?? null)
        if (session?.user) {
          await loadTeacherProfile(session.user.id)
        } else {
          setTeacher(null)
          setLoading(false)
        }
      })()
    })

    return () => subscription.unsubscribe()
  }, [])

  const loadTeacherProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('teachers')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (error) throw error
      setTeacher(data)
    } catch (error) {
      console.error('Error loading teacher profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    return { data, error }
  }

  const signUp = async (email, password, fullName, halaqaName) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    })

    if (data.user && !error) {
      const { error: profileError } = await supabase
        .from('teachers')
        .insert([
          {
            id: data.user.id,
            full_name: fullName,
            halaqa_name: halaqaName,
          },
        ])

      if (profileError) {
        console.error('Error creating teacher profile:', profileError)
        return { data, error: profileError }
      }
    }

    return { data, error }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (!error) {
      setUser(null)
      setTeacher(null)
    }
    return { error }
  }

  const value = {
    user,
    teacher,
    loading,
    signIn,
    signUp,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
