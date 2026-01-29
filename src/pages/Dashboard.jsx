import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../supabaseClient'
import Layout from '../components/Layout'

export default function Dashboard() {
  const { teacher } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeStudents: 0,
    todayAttendance: 0,
    totalEvaluations: 0,
  })
  const [recentStudents, setRecentStudents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (teacher) {
      loadDashboardData()
    }
  }, [teacher])

  const loadDashboardData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0]

      const [studentsData, attendanceData, evaluationsData, recentStudentsData] = await Promise.all([
        supabase
          .from('students')
          .select('id, is_active')
          .eq('teacher_id', teacher.id),
        supabase
          .from('attendance')
          .select('id')
          .eq('teacher_id', teacher.id)
          .eq('attendance_date', today),
        supabase
          .from('evaluations')
          .select('id')
          .eq('teacher_id', teacher.id),
        supabase
          .from('students')
          .select('*')
          .eq('teacher_id', teacher.id)
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(5),
      ])

      const totalStudents = studentsData.data?.length || 0
      const activeStudents = studentsData.data?.filter(s => s.is_active).length || 0

      setStats({
        totalStudents,
        activeStudents,
        todayAttendance: attendanceData.data?.length || 0,
        totalEvaluations: evaluationsData.data?.length || 0,
      })

      setRecentStudents(recentStudentsData.data || [])
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const quickActions = [
    {
      title: 'تسجيل الحضور',
      description: 'تسجيل حضور الطلاب اليوم',
      icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
      color: 'bg-blue-500',
      onClick: () => navigate('/attendance'),
    },
    {
      title: 'إضافة طالب',
      description: 'إضافة طالب جديد للحلقة',
      icon: 'M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z',
      color: 'bg-emerald-500',
      onClick: () => navigate('/students'),
    },
    {
      title: 'تقييم طالب',
      description: 'إضافة تقييم جديد',
      icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
      color: 'bg-purple-500',
      onClick: () => navigate('/evaluations'),
    },
  ]

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
            <p className="text-gray-600">جاري التحميل...</p>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">مرحباً، {teacher?.full_name}</h2>
          <p className="text-gray-600">نظرة عامة على حلقتك</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
            <div className="text-3xl font-bold mb-1">{stats.activeStudents}</div>
            <div className="text-emerald-100">طالب نشط</div>
          </div>
          <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <div className="text-3xl font-bold mb-1">{stats.todayAttendance}</div>
            <div className="text-blue-100">حضور اليوم</div>
          </div>
          <div className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
            <div className="text-3xl font-bold mb-1">{stats.totalEvaluations}</div>
            <div className="text-purple-100">إجمالي التقييمات</div>
          </div>
          <div className="card bg-gradient-to-br from-amber-500 to-amber-600 text-white">
            <div className="text-3xl font-bold mb-1">{stats.totalStudents}</div>
            <div className="text-amber-100">إجمالي الطلاب</div>
          </div>
        </div>

        <div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">الإجراءات السريعة</h3>
          <div className="grid md:grid-cols-3 gap-4">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={action.onClick}
                className="card-interactive text-right"
              >
                <div className="flex items-start gap-4">
                  <div className={`${action.color} text-white p-3 rounded-lg`}>
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={action.icon} />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 mb-1">{action.title}</h4>
                    <p className="text-sm text-gray-600">{action.description}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {recentStudents.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">الطلاب الجدد</h3>
              <button
                onClick={() => navigate('/students')}
                className="text-emerald-600 hover:text-emerald-700 font-semibold"
              >
                عرض الكل ←
              </button>
            </div>
            <div className="card">
              <div className="space-y-3">
                {recentStudents.map((student) => (
                  <div
                    key={student.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                    onClick={() => navigate(`/students/${student.id}`)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-emerald-100 text-emerald-600 rounded-full p-2">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">{student.full_name}</div>
                        <div className="text-sm text-gray-600">العمر: {student.age} سنة</div>
                      </div>
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(student.enrollment_date).toLocaleDateString('ar-SA')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
