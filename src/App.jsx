import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

const INITIAL_COLORS = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#007AFF', '#5856D6', '#AF52DE'];

const App = () => {
  const getTodayStr = () => new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(getTodayStr());
  const [allData, setAllData] = useState(() => JSON.parse(localStorage.getItem('study-app-data')) || {});
  const [examHistory, setExamHistory] = useState(() => JSON.parse(localStorage.getItem('study-exam-history')) || []);
  const [subjects, setSubjects] = useState(() => JSON.parse(localStorage.getItem('study-subjects')) || ['국어', '수학', '영어', '과학', '사회']);
  const [cumulativeRecords, setCumulativeRecords] = useState(() => 
    JSON.parse(localStorage.getItem('study-cumulative')) || subjects.reduce((acc, sub) => ({ ...acc, [sub]: 0 }), {})
  );

  const [view, setView] = useState('planner');
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [currentSubject, setCurrentSubject] = useState('과목 선택');
  const [startTime, setStartTime] = useState(null);
  const [examName, setExamName] = useState('');

  const currentDayData = allData[selectedDate] || { records: {}, scores: {}, logs: [] };

  useEffect(() => {
    localStorage.setItem('study-app-data', JSON.stringify(allData));
    localStorage.setItem('study-exam-history', JSON.stringify(examHistory));
    localStorage.setItem('study-subjects', JSON.stringify(subjects));
    localStorage.setItem('study-cumulative', JSON.stringify(cumulativeRecords));
  }, [allData, examHistory, subjects, cumulativeRecords]);

  useEffect(() => {
    let interval;
    if (isRunning) {
      if (!startTime) setStartTime(new Date());
      interval = setInterval(() => setSeconds(prev => prev + 1), 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isRunning, startTime]);

  const resetAllData = () => {
    if (window.confirm("정말로 모든 데이터를 삭제하시겠습니까?")) {
      setAllData({}); setExamHistory([]); 
      setCumulativeRecords(subjects.reduce((acc, sub) => ({ ...acc, [sub]: 0 }), {}));
      alert("초기화되었습니다.");
    }
  };

  const addSubject = () => {
    const newSub = prompt("추가할 과목명:");
    if (newSub && !subjects.includes(newSub)) {
      setSubjects([...subjects, newSub]);
      setCumulativeRecords({ ...cumulativeRecords, [newSub]: 0 });
    }
  };

  const saveStudyTime = () => {
    if (seconds === 0 || currentSubject === '과목 선택') return;
    const now = new Date();
    const newLog = {
      id: Date.now(),
      subject: currentSubject,
      startHour: startTime.getHours(),
      startMin: startTime.getMinutes(),
      endHour: now.getHours(),
      endMin: now.getMinutes(),
      color: INITIAL_COLORS[subjects.indexOf(currentSubject) % INITIAL_COLORS.length]
    };

    setAllData({
      ...allData,
      [selectedDate]: {
        ...currentDayData,
        records: { ...currentDayData.records, [currentSubject]: (currentDayData.records[currentSubject] || 0) + seconds },
        logs: [...(currentDayData.logs || []), newLog]
      }
    });
    setCumulativeRecords({ ...cumulativeRecords, [currentSubject]: (cumulativeRecords[currentSubject] || 0) + seconds });
    setSeconds(0); setIsRunning(false); setStartTime(null);
  };

  // 타임라인 시간 배열 생성: 5시 ~ 다음날 2시
  const timelineHours = [5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,0,1,2];

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.dateNav}>
        <button onClick={() => {
          const d = new Date(selectedDate); d.setDate(d.getDate() - 1);
          setSelectedDate(d.toISOString().split('T')[0]);
        }} style={styles.iconBtn}>◀</button>
        <div style={{ textAlign: 'center' }}>
          <div style={styles.dateLabel}>{selectedDate === getTodayStr() ? "TODAY" : "RECORD"}</div>
          <div style={styles.dateText}>{selectedDate}</div>
        </div>
        <button onClick={() => {
          const d = new Date(selectedDate); d.setDate(d.getDate() + 1);
          if (d.toISOString().split('T')[0] <= getTodayStr()) setSelectedDate(d.toISOString().split('T')[0]);
        }} style={styles.iconBtn}>▶</button>
      </div>

      {/* Timer */}
      {view === 'planner' && selectedDate === getTodayStr() && (
        <div style={styles.timerBar}>
          <div style={{ flex: 1, fontWeight: '800' }}>{currentSubject}</div>
          <div style={styles.timerClock}>{new Date(seconds * 1000).toISOString().substr(11, 8)}</div>
          <div style={{ flex: 1, display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <button onClick={() => setIsRunning(!isRunning)} style={isRunning ? styles.stopBtn : styles.startBtn}>{isRunning ? 'STOP' : 'START'}</button>
            <button onClick={saveStudyTime} style={styles.saveBtn}>SAVE</button>
          </div>
        </div>
      )}

      <div style={{ paddingBottom: '110px' }}>
        {view === 'planner' && (
          <div style={styles.mainLayout}>
            <div style={styles.sideCol}>
              <h3 style={styles.sectTitle}>Subjects</h3>
              {subjects.map((sub, i) => (
                <button key={sub} onClick={() => setCurrentSubject(sub)} style={styles.subBtn(currentSubject === sub, INITIAL_COLORS[i % INITIAL_COLORS.length])}>{sub}</button>
              ))}
              <button onClick={addSubject} style={styles.addBtn}>+ 추가</button>
            </div>
            <div style={styles.mainCol}>
              <div style={styles.card}>
                <h3 style={styles.sectTitle}>Timeline (05:00 - 02:00)</h3>
                <div style={styles.timelineScroll}>
                  {timelineHours.map(hour => (
                    <div key={hour} style={styles.timelineRow}>
                      <div style={styles.hourLabel}>{hour}시</div>
                      <div style={styles.slotGroup}>
                        {[0, 10, 20, 30, 40, 50].map(min => {
                          const active = currentDayData.logs?.find(l => {
                            const s = l.startHour * 60 + l.startMin;
                            const e = l.endHour * 60 + l.endMin;
                            const cur = hour * 60 + min;
                            // 0시, 1시, 2시 처리 로직 (단순 비교를 위해 24시 이상으로 변환하지 않고 로그 자체 기록과 비교)
                            return cur >= s && cur < e;
                          });
                          return <div key={min} style={{ ...styles.timeSlot, backgroundColor: active ? active.color : '#F2F2F7' }} />;
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'ratio' && (
          <div style={styles.pageContent}>
            <h1 style={styles.pageTitle}>공부 비중 (%)</h1>
            <div style={{ ...styles.card, height: '300px' }}>
              <ResponsiveContainer><PieChart><Pie data={subjects.map(s => ({ name: s, value: currentDayData.records[s] || 0 }))} innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value" stroke="none">{subjects.map((_, i) => <Cell key={i} fill={INITIAL_COLORS[i % INITIAL_COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
            </div>
            <div style={{ marginTop: '20px' }}>
              {subjects.map((sub, i) => {
                const subSec = currentDayData.records[sub] || 0;
                const total = Object.values(currentDayData.records).reduce((a, b) => a + b, 0);
                if (subSec === 0) return null;
                return (
                  <div key={sub} style={styles.ratioRow}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: INITIAL_COLORS[i % INITIAL_COLORS.length] }} /><span style={{ fontWeight: '600' }}>{sub}</span></div>
                    <span style={{ fontWeight: '800', color: '#007AFF' }}>{((subSec / total) * 100).toFixed(1)}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === 'efficiency' && (
          <div style={styles.pageContent}>
            <h1 style={styles.pageTitle}>학습 효율 리포트</h1>
            <div style={styles.card}>
              <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <input type="text" value={examName} onChange={e => setExamName(e.target.value)} style={styles.examInp} placeholder="시험 명" />
                <button onClick={() => {
                   if(!examName) return alert("시험 명 입력!");
                   setExamHistory([...examHistory, { id: Date.now(), name: examName, date: selectedDate, scores: { ...currentDayData.scores }, cumulativeRecords: { ...cumulativeRecords } }]);
                   setCumulativeRecords(subjects.reduce((acc, s) => ({ ...acc, [s]: 0 }), {})); setExamName(''); alert("저장 완료!");
                }} style={styles.saveBtnSmall}>저장 & 리셋</button>
              </div>
              {subjects.map(sub => (
                <div key={sub} style={styles.scoreRow}><span>{sub} 점수</span><input type="number" value={currentDayData.scores[sub] || ''} onChange={e => setAllData({...allData, [selectedDate]: {...currentDayData, scores: {...currentDayData.scores, [sub]: e.target.value}}})} style={styles.scoreInp} /></div>
              ))}
            </div>
            <button onClick={resetAllData} style={styles.dangerBtn}>⚠️ 데이터 전체 초기화</button>
          </div>
        )}
      </div>

      <div style={styles.tabBar}>
        <button onClick={() => setView('planner')} style={styles.tabBtn(view === 'planner')}>📅<span>플래너</span></button>
        <button onClick={() => setView('ratio')} style={styles.tabBtn(view === 'ratio')}>📊<span>비율</span></button>
        <button onClick={() => setView('efficiency')} style={styles.tabBtn(view === 'efficiency')}>📈<span>효율</span></button>
      </div>
    </div>
  );
};

const styles = {
  container: { backgroundColor: '#F2F2F7', minHeight: '100vh', fontFamily: '-apple-system, sans-serif' },
  dateNav: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 25px', backgroundColor: 'white', borderBottom: '0.5px solid #C6C6C8' },
  dateLabel: { fontSize: '10px', color: '#8E8E93', fontWeight: 'bold' },
  dateText: { fontSize: '17px', fontWeight: '800' },
  iconBtn: { border: 'none', background: 'none', fontSize: '18px', cursor: 'pointer' },
  timerBar: { display: 'flex', alignItems: 'center', padding: '15px 25px', backgroundColor: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(10px)', position: 'sticky', top: 0, zIndex: 10, borderBottom: '0.5px solid #C6C6C8' },
  timerClock: { fontSize: '24px', fontWeight: '200', fontVariantNumeric: 'tabular-nums' },
  startBtn: { padding: '8px 15px', backgroundColor: '#34C759', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '12px' },
  stopBtn: { padding: '8px 15px', backgroundColor: '#FF3B30', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '12px' },
  saveBtn: { padding: '8px 15px', backgroundColor: '#007AFF', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '12px' },
  mainLayout: { display: 'flex', padding: '20px', gap: '15px' },
  sideCol: { flex: 0.8, display: 'flex', flexDirection: 'column', gap: '8px' },
  mainCol: { flex: 2.5 },
  card: { backgroundColor: 'white', padding: '20px', borderRadius: '25px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' },
  sectTitle: { fontSize: '15px', fontWeight: '700', marginBottom: '15px' },
  subBtn: (a, c) => ({ padding: '12px', borderRadius: '12px', border: 'none', textAlign: 'left', backgroundColor: a ? c : 'white', color: a ? 'white' : '#1C1C1E', fontWeight: '700', fontSize: '13px' }),
  addBtn: { padding: '10px', borderRadius: '12px', border: '1px dashed #C6C6C8', backgroundColor: 'transparent', color: '#8E8E93', fontSize: '12px' },
  timelineScroll: { maxHeight: '600px', overflowY: 'auto' },
  timelineRow: { display: 'flex', alignItems: 'center', marginBottom: '4px' },
  hourLabel: { width: '35px', fontSize: '10px', color: '#8E8E93' },
  slotGroup: { flex: 1, display: 'flex', gap: '2px' },
  timeSlot: { flex: 1, height: '22px', borderRadius: '3px' },
  pageContent: { padding: '30px 20px', maxWidth: '500px', margin: '0 auto' },
  pageTitle: { fontSize: '24px', fontWeight: '800', marginBottom: '20px' },
  ratioRow: { display: 'flex', justifyContent: 'space-between', padding: '12px 10px', borderBottom: '0.5px solid #E5E5EA' },
  examInp: { flex: 1, padding: '10px', border: 'none', backgroundColor: '#F2F2F7', borderRadius: '10px' },
  scoreRow: { display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '0.5px solid #F2F2F7' },
  scoreInp: { width: '50px', border: '1px solid #E5E5EA', borderRadius: '8px', textAlign: 'center' },
  saveBtnSmall: { padding: '10px 15px', backgroundColor: '#34C759', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold' },
  dangerBtn: { width: '100%', marginTop: '30px', padding: '15px', backgroundColor: 'transparent', color: '#FF3B30', border: '1px solid #FF3B30', borderRadius: '15px', fontWeight: '700' },
  tabBar: { position: 'fixed', bottom: 0, width: '100%', height: '85px', backgroundColor: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(15px)', display: 'flex', justifyContent: 'space-around', paddingBottom: '15px', borderTop: '0.5px solid #C6C6C8' },
  tabBtn: (a) => ({ border: 'none', background: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', color: a ? '#007AFF' : '#8E8E93', fontWeight: '700', fontSize: '11px' })
};

export default App;