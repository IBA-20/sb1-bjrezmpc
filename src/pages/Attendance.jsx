import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../supabaseClient'
import Layout from '../components/Layout'

export default function Attendance() {
  const { teacher } = useAuth()
  const [students, setStudents] = useState([])
  const [attendanceRecords, setAttendanceRecords] = useState({})
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (teacher) {
      loadData()
    }
  }, [teacher, selectedDate])

  const loadData = async () => {
    try {
      const [studentsData, attendanceData] = await Promise.all([
        supabase
          .from('students')
          .select('*')
          .eq('teacher_id', teacher.id)
          .eq('is_active', true)
          .order('full_name', { ascending: true }),
        supabase
          .from('attendance')
          .select('*')
          .eq('teacher_id', teacher.id)
          .eq('attendance_date', selectedDate),
      ])

      setStudents(studentsData.data || [])

      const records = {}
      attendanceData.data?.forEach((record) => {
        records[record.student_id] = {
          id: record.id,
          status: record.status,
          excuse_note: record.excuse_note || '',
        }
      })
      setAttendanceRecords(records)
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = (studentId, status) => {
    setAttendanceRecords({
      ...attendanceRecords,
      [studentId]: {
        ...attendanceRecords[studentId],
        status,
        excuse_note: attendanceRecords[studentId]?.excuse_note || '',
      },
    })
  }

  const handleExcuseNoteChange = (studentId, note) => {
    setAttendanceRecords({
      ...attendanceRecords,
      [studentId]: {
        ...attendanceRecords[studentId],
        excuse_note: note,
      },
    })
  }

  const handleSaveAttendance = async () => {
    setSaving(true)

    try {
      const updates = []
      const inserts = []

      for (const studentId in attendanceRecords) {
        const record = attendanceRecords[studentId]
        if (!record.status) continue

        if (record.id) {
          updates.push(
            supabase
              .from('attendance')
              .update({
                status: record.status,
                excuse_note: record.excuse_note,
              })
              .eq('id', record.id)
          )
        } else {
          inserts.push({
            student_id: studentId,
            teacher_id: teacher.id,
            attendance_date: selectedDate,
            status: record.status,
            excuse_note: record.excuse_note,
          })
        }
      }

      await Promise.all(updates)

      if (inserts.length > 0) {
        await supabase.from('attendance').insert(inserts)
      }

      alert('تم حفظ الحضور بنجاح')
      loadData()
    } catch (error) {
      console.error('Error saving attendance:', error)
      alert('حدث خطأ أثناء حفظ الحضور')
    } finally {
      setSaving(false)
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

  const statusOptions = [
    { value: 'present', label: 'حاضر', color: 'bg-emerald-500', textColor: 'text-white' },
    { value: 'absent_excused', label: 'غائب بعذر', color: 'bg-amber-500', textColor: 'text-white' },
    { value: 'absent_unexcused', label: 'غائب بدون عذر', color: 'bg-red-500', textColor: 'text-white' },
  ]

  const markedCount = Object.values(attendanceRecords).filter(r => r.status).length

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">تسجيل الحضور</h2>
          <p className="text-gray-600 mt-1">تسجيل حضور وغياب الطلاب</p>
        </div>

        <div className="card">
          <div className="space-y-4">
            <div>
              <label htmlFor="date" className="block text-sm font-semibold text-gray-700 mb-2">
                التاريخ
              </label>
              <input
                id="date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="input-field max-w-xs"
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm text-gray-600">الطلاب المسجلون</p>
                <p className="text-2xl font-bold text-gray-900">{markedCount} / {students.length}</p>
              </div>
              <button
                onClick={handleSaveAttendance}
                disabled={saving || markedCount === 0}
                className="btn-primary"
              >
                {saving ? 'جاري الحفظ...' : 'حفظ الحضور'}
              </button>
            </div>
          </div>
        </div>

        {students.length === 0 ? (
          <div className="card text-center py-12">
            <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">لا يوجد طلاب نشطين</h3>
            <p className="text-gray-600">يرجى إضافة طلاب أولاً</p>
          </div>
        ) : (
          <div className="space-y-3">
            {students.map((student) => {
              const record = attendanceRecords[student.id] || {}
              const currentStatus = record.status

              return (
                <div key={student.id} className="card">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="bg-emerald-100 text-emerald-600 rounded-full p-2">
                          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900">{student.full_name}</h3>
                          <p className="text-sm text-gray-600">العمر: {student.age} سنة</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {statusOptions.map((option) => (
                        <button
                          key={option.value}
                          onClick={() => handleStatusChange(student.id, option.value)}
                          className={`py-3 px-4 rounded-lg font-semibold transition-all ${
                            currentStatus === option.value
                              ? `${option.color} ${option.textColor} shadow-md scale-105`
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>

                    {(currentStatus === 'absent_excused' || currentStatus === 'absent_unexcused') && (
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          ملاحظات {currentStatus === 'absent_excused' ? '(سبب الغياب)' : '(اختياري)'}
                        </label>
                        <textarea
                          value={record.excuse_note || ''}
                          onChange={(e) => handleExcuseNoteChange(student.id, e.target.value)}
                          className="input-field resize-none"
                          rows="2"
                          placeholder="أضف ملاحظات..."
                        />
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Layout>
  )
}
