import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../supabaseClient'
import Layout from '../components/Layout'

export default function StudentDetail() {
  const { id } = useParams()
  const { teacher } = useAuth()
  const navigate = useNavigate()
  const [student, setStudent] = useState(null)
  const [surahProgress, setSurahProgress] = useState([])
  const [recentEvaluations, setRecentEvaluations] = useState([])
  const [attendanceStats, setAttendanceStats] = useState({
    present: 0,
    absent: 0,
    excused: 0,
  })
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)

  useEffect(() => {
    if (teacher) {
      loadStudentData()
    }
  }, [teacher, id])

  const loadStudentData = async () => {
    try {
      const [studentData, progressData, evaluationsData, attendanceData] = await Promise.all([
        supabase
          .from('students')
          .select('*')
          .eq('id', id)
          .eq('teacher_id', teacher.id)
          .maybeSingle(),
        supabase
          .from('surah_progress')
          .select('*')
          .eq('student_id', id)
          .order('surah_number', { ascending: true }),
        supabase
          .from('evaluations')
          .select('*')
          .eq('student_id', id)
          .order('evaluation_date', { ascending: false })
          .limit(5),
        supabase
          .from('attendance')
          .select('status')
          .eq('student_id', id),
      ])

      if (studentData.error || !studentData.data) {
        navigate('/students')
        return
      }

      setStudent(studentData.data)
      setSurahProgress(progressData.data || [])
      setRecentEvaluations(evaluationsData.data || [])

      const stats = {
        present: 0,
        absent: 0,
        excused: 0,
      }

      attendanceData.data?.forEach((record) => {
        if (record.status === 'present') stats.present++
        else if (record.status === 'absent_excused') stats.excused++
        else stats.absent++
      })

      setAttendanceStats(stats)
    } catch (error) {
      console.error('Error loading student data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleActive = async () => {
    try {
      const { error } = await supabase
        .from('students')
        .update({ is_active: !student.is_active })
        .eq('id', id)

      if (error) throw error
      setStudent({ ...student, is_active: !student.is_active })
    } catch (error) {
      console.error('Error updating student status:', error)
    }
  }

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

  if (!student) return null

  const totalAttendance = attendanceStats.present + attendanceStats.absent + attendanceStats.excused
  const attendanceRate = totalAttendance > 0 ? ((attendanceStats.present / totalAttendance) * 100).toFixed(1) : 0

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/students')}
            className="text-gray-600 hover:text-gray-900"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-2xl font-bold text-gray-900">معلومات الطالب</h2>
        </div>

        <div className="card">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className={`rounded-full p-4 ${student.is_active ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-600'}`}>
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">{student.full_name}</h3>
                <p className="text-gray-600">العمر: {student.age} سنة</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowEditModal(true)}
                className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                title="تعديل"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-gray-200">
                <span className="text-gray-600">رقم هاتف ولي الأمر</span>
                <span className="font-semibold">{student.parent_phone || 'غير محدد'}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-200">
                <span className="text-gray-600">تاريخ الالتحاق</span>
                <span className="font-semibold">{new Date(student.enrollment_date).toLocaleDateString('ar-SA')}</span>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-gray-200">
                <span className="text-gray-600">الحالة</span>
                <button
                  onClick={handleToggleActive}
                  className={`px-4 py-1 rounded-full text-sm font-semibold ${
                    student.is_active
                      ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {student.is_active ? 'نشط' : 'غير نشط'}
                </button>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-200">
                <span className="text-gray-600">السور المحفوظة</span>
                <span className="font-semibold">{surahProgress.length} سورة</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="card bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
            <div className="text-3xl font-bold mb-1">{attendanceRate}%</div>
            <div className="text-emerald-100">نسبة الحضور</div>
          </div>
          <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <div className="text-3xl font-bold mb-1">{attendanceStats.present}</div>
            <div className="text-blue-100">أيام الحضور</div>
          </div>
          <div className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
            <div className="text-3xl font-bold mb-1">{surahProgress.length}</div>
            <div className="text-purple-100">السور المحفوظة</div>
          </div>
        </div>

        <div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">السور المحفوظة</h3>
          {surahProgress.length === 0 ? (
            <div className="card text-center py-8">
              <p className="text-gray-600">لم يتم تسجيل أي سور بعد</p>
            </div>
          ) : (
            <div className="card">
              <div className="grid md:grid-cols-2 gap-3">
                {surahProgress.map((progress) => (
                  <div
                    key={progress.id}
                    className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-emerald-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold text-sm">
                        {progress.surah_number}
                      </div>
                      <span className="font-semibold text-gray-900">{progress.surah_name}</span>
                    </div>
                    <span className="text-sm text-gray-600">
                      {new Date(progress.completion_date).toLocaleDateString('ar-SA')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-900">التقييمات الأخيرة</h3>
            <button
              onClick={() => navigate('/evaluations')}
              className="text-emerald-600 hover:text-emerald-700 font-semibold"
            >
              عرض الكل ←
            </button>
          </div>
          {recentEvaluations.length === 0 ? (
            <div className="card text-center py-8">
              <p className="text-gray-600">لم يتم إضافة تقييمات بعد</p>
            </div>
          ) : (
            <div className="card space-y-3">
              {recentEvaluations.map((evaluation) => (
                <div key={evaluation.id} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-gray-900">{evaluation.surah_name}</span>
                    <span className="text-sm text-gray-600">
                      {new Date(evaluation.evaluation_date).toLocaleDateString('ar-SA')}
                    </span>
                  </div>
                  <div className="flex gap-2 mb-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      evaluation.memorization_status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}>
                      {evaluation.memorization_status === 'completed' ? 'مكتمل' : 'قيد المراجعة'}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      evaluation.performance_rating === 'excellent'
                        ? 'bg-green-100 text-green-700'
                        : evaluation.performance_rating === 'good'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-orange-100 text-orange-700'
                    }`}>
                      {evaluation.performance_rating === 'excellent'
                        ? 'ممتاز'
                        : evaluation.performance_rating === 'good'
                        ? 'جيد'
                        : 'يحتاج تحسين'}
                    </span>
                  </div>
                  {evaluation.notes && (
                    <p className="text-sm text-gray-600">{evaluation.notes}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showEditModal && (
        <EditStudentModal
          student={student}
          onClose={() => setShowEditModal(false)}
          onSuccess={() => {
            setShowEditModal(false)
            loadStudentData()
          }}
        />
      )}
    </Layout>
  )
}

function EditStudentModal({ student, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    full_name: student.full_name,
    age: student.age,
    parent_phone: student.parent_phone || '',
    enrollment_date: student.enrollment_date,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { error } = await supabase
        .from('students')
        .update({
          full_name: formData.full_name,
          age: parseInt(formData.age),
          parent_phone: formData.parent_phone,
          enrollment_date: formData.enrollment_date,
        })
        .eq('id', student.id)

      if (error) throw error
      onSuccess()
    } catch (err) {
      setError('حدث خطأ أثناء تحديث البيانات')
      console.error('Error updating student:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900">تعديل بيانات الطالب</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-center">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="full_name" className="block text-sm font-semibold text-gray-700 mb-2">
              اسم الطالب الكامل *
            </label>
            <input
              id="full_name"
              name="full_name"
              type="text"
              value={formData.full_name}
              onChange={handleChange}
              className="input-field"
              required
              disabled={loading}
            />
          </div>

          <div>
            <label htmlFor="age" className="block text-sm font-semibold text-gray-700 mb-2">
              العمر *
            </label>
            <input
              id="age"
              name="age"
              type="number"
              min="5"
              max="100"
              value={formData.age}
              onChange={handleChange}
              className="input-field"
              required
              disabled={loading}
            />
          </div>

          <div>
            <label htmlFor="parent_phone" className="block text-sm font-semibold text-gray-700 mb-2">
              رقم هاتف ولي الأمر
            </label>
            <input
              id="parent_phone"
              name="parent_phone"
              type="tel"
              value={formData.parent_phone}
              onChange={handleChange}
              className="input-field"
              disabled={loading}
            />
          </div>

          <div>
            <label htmlFor="enrollment_date" className="block text-sm font-semibold text-gray-700 mb-2">
              تاريخ الالتحاق *
            </label>
            <input
              id="enrollment_date"
              name="enrollment_date"
              type="date"
              value={formData.enrollment_date}
              onChange={handleChange}
              className="input-field"
              required
              disabled={loading}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'جاري الحفظ...' : 'حفظ التغييرات'}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="btn-secondary flex-1"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
