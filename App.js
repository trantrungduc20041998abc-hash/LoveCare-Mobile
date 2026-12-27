import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, Pressable, ScrollView, StyleSheet, StatusBar, Alert, Switch, Platform, Share } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }) });
const BLUE = '#66C8FF';
const tabs = [
  { id: 'home', label: 'Tổng quan', icon: 'grid-outline' },
  { id: 'health', label: 'Sức khỏe', icon: 'heart-outline' },
  { id: 'reminders', label: 'Nhắc nhở', icon: 'alarm-outline' },
  { id: 'extras', label: 'Thói quen+', icon: 'leaf-outline' },
  { id: 'settings', label: 'Riêng tư', icon: 'shield-checkmark-outline' },
];
const emptyHealth = { heart: '', sys: '', dia: '', weight: '', height: '', sleep: '', water: '', note: '' };
const reminderPresets = ['Uống nước 💧', 'Uống thuốc 💊', 'Đo huyết áp ❤️', 'Vận động nhẹ 🚶', 'Đi ngủ 🌙'];
const validNumber = (v, min, max) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= min && Number(v) <= max);
const todayKey = () => new Date().toDateString();
const defaultHabits = () => [{id:'water',name:'Uống đủ nước',icon:'💧',done:false,day:todayKey()},{id:'move',name:'Vận động nhẹ',icon:'🚶',done:false,day:todayKey()},{id:'sleep',name:'Ngủ đúng giờ',icon:'🌙',done:false,day:todayKey()},{id:'medicine',name:'Uống thuốc đúng lịch',icon:'💊',done:false,day:todayKey()}];

export default function App() {
  const [tab, setTab] = useState('home');
  const [logs, setLogs] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [health, setHealth] = useState(emptyHealth);
  const [remText, setRemText] = useState('');
  const [remTime, setRemTime] = useState('08:00');
  const [notificationPermission, setNotificationPermission] = useState('unknown');
  const [notice, setNotice] = useState('');
  const [habits, setHabits] = useState(defaultHabits());
  const [wellness, setWellness] = useState([]);
  const [mood, setMood] = useState('😊');
  const [moodNote, setMoodNote] = useState('');
  const [medicineName, setMedicineName] = useState('');
  const [medicineDose, setMedicineDose] = useState('');
  const [appointmentText, setAppointmentText] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [backupText, setBackupText] = useState('');
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  const [trendRange, setTrendRange] = useState(7);

  const persistLogs = async (next) => { setLogs(next); await AsyncStorage.setItem('lc_logs', JSON.stringify(next)); };
  const persistReminders = async (next) => { setReminders(next); await AsyncStorage.setItem('lc_reminders', JSON.stringify(next)); };
  const persistHabits = async (next) => { setHabits(next); await AsyncStorage.setItem('lc_habits', JSON.stringify(next)); };
  const persistWellness = async (next) => { setWellness(next); await AsyncStorage.setItem('lc_wellness', JSON.stringify(next)); };

  useEffect(() => {
    (async () => {
      try {
        const [l, r, h, w] = await Promise.all([
          AsyncStorage.getItem('lc_logs'), AsyncStorage.getItem('lc_reminders'),
          AsyncStorage.getItem('lc_habits'), AsyncStorage.getItem('lc_wellness'),
        ]);
        if (l) setLogs(JSON.parse(l));
        if (r) setReminders(JSON.parse(r));
        if (h) { const loaded = JSON.parse(h); const refreshed = loaded.map(x => ({...x, done:x.day === todayKey() ? !!x.done : false, day:todayKey()})); setHabits(refreshed); if (JSON.stringify(loaded)!==JSON.stringify(refreshed)) await AsyncStorage.setItem('lc_habits',JSON.stringify(refreshed)); }
        if (w) setWellness(JSON.parse(w));
        const permission = await Notifications.getPermissionsAsync();
        setNotificationPermission(permission.status || 'unknown');
        const bio = await SecureStore.getItemAsync('lc_biometric_lock');
        if (bio === '1') { setBiometricEnabled(true); setLocked(true); const result = await LocalAuthentication.authenticateAsync({ promptMessage:'Mở khóa LoveCare', cancelLabel:'Hủy', disableDeviceFallback:false }); if (result.success) setLocked(false); }
      } catch {
        setNotice('Không thể đọc dữ liệu lưu trên thiết bị.');
      }
    })();
  }, []);

  const saveHealth = async () => {
    const ranges = [['heart',20,250,'Nhịp tim'],['sys',50,260,'Huyết áp tâm thu'],['dia',30,160,'Huyết áp tâm trương'],['weight',1,500,'Cân nặng'],['height',50,250,'Chiều cao'],['sleep',0,24,'Giấc ngủ'],['water',0,10000,'Lượng nước']];
    for (const [key,min,max,label] of ranges) if (!validNumber(health[key],min,max)) { setNotice(`${label} nằm ngoài phạm vi hợp lệ.`); return; }
    if (health.height && Number(health.height) < 50) { setNotice('Chiều cao cần nhập theo cm.'); return; }
    if (health.sys && health.dia && Number(health.sys) <= Number(health.dia)) { setNotice('Huyết áp tâm thu cần lớn hơn tâm trương.'); return; }
    if (!Object.values(health).some(v => String(v).trim())) { setNotice('Hãy nhập ít nhất một chỉ số.'); return; }
    const row = { ...health, id: String(Date.now()), created_at: new Date().toISOString() };
    const next = [row, ...logs]; await persistLogs(next);
    setNotice('Đã lưu nhật ký an toàn trên thiết bị này.');
    setHealth(emptyHealth);
  };

  const addReminder = async () => {
    if (!remText.trim()) { setNotice('Nhập nội dung nhắc nhở trước nhé.'); return; }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(remTime)) { setNotice('Thời gian cần đúng định dạng HH:MM, ví dụ 08:30.'); return; }
    let notificationId = null;
    try {
      const p = await Notifications.getPermissionsAsync();
      if (p.status !== 'granted') {
        const req = await Notifications.requestPermissionsAsync();
        if (req.status !== 'granted') throw new Error('Bạn chưa cấp quyền thông báo.');
        setNotificationPermission(req.status);
      }
      if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('lovecare-reminders', { name: 'Nhắc nhở LoveCare', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 250, 250], lightColor: '#2788E8' });
      const [hour, minute] = remTime.split(':').map(Number);
      notificationId = await Notifications.scheduleNotificationAsync({ content: { title: 'LoveCare 💙', body: remText.trim(), sound: true, ...(Platform.OS === 'android' ? { channelId: 'lovecare-reminders' } : {}) }, trigger: { hour, minute, repeats: true } });
    } catch (e) { setNotice('Đã lưu lời nhắc nhưng chưa bật được thông báo: ' + (e.message || 'hãy kiểm tra quyền thông báo.')); }
    const next = [{ id: String(Date.now()), text: remText.trim(), time: remTime, enabled: true, notificationId }, ...reminders];
    await persistReminders(next); setRemText(''); setNotice(notificationId ? 'Đã thêm lời nhắc và bật thông báo hằng ngày.' : 'Đã lưu lời nhắc trong ứng dụng.');
  };

  const toggleReminder = async (item) => {
    const enabled = !item.enabled;
    let notificationId = item.notificationId;
    try {
      if (enabled) {
        const permission = await Notifications.getPermissionsAsync();
        if (permission.status !== 'granted') { const requested = await Notifications.requestPermissionsAsync(); if (requested.status !== 'granted') throw new Error('Bạn chưa cấp quyền thông báo.'); setNotificationPermission(requested.status); }
        const [hour, minute] = item.time.split(':').map(Number);
        if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('lovecare-reminders', { name: 'Nhắc nhở LoveCare', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 250, 250], lightColor: '#2788E8' });
        notificationId = await Notifications.scheduleNotificationAsync({ content: { title: 'LoveCare 💙', body: item.text, sound: true, ...(Platform.OS === 'android' ? { channelId: 'lovecare-reminders' } : {}) }, trigger: { hour, minute, repeats: true } });
      } else if (notificationId) { await Notifications.cancelScheduledNotificationAsync(notificationId); notificationId = null; }
    } catch (e) { setNotice('Không thay đổi được lịch thông báo: ' + e.message); return; }
    await persistReminders(reminders.map(r => r.id === item.id ? { ...r, enabled, notificationId } : r));
  };

  const deleteReminder = async (item) => {
    if (item.notificationId) try { await Notifications.cancelScheduledNotificationAsync(item.notificationId); } catch {}
    await persistReminders(reminders.filter(r => r.id !== item.id));
  };

  const toggleBiometric = async (value) => {
    if (value) {
      const hardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hardware || !enrolled) { setNotice('Thiết bị chưa hỗ trợ hoặc chưa thiết lập sinh trắc học.'); return; }
      const result = await LocalAuthentication.authenticateAsync({ promptMessage:'Xác nhận bật khóa LoveCare' });
      if (!result.success) { setNotice('Chưa bật khóa sinh trắc học.'); return; }
      await SecureStore.setItemAsync('lc_biometric_lock','1'); setBiometricEnabled(true); setNotice('Đã bật khóa sinh trắc học cho lần mở ứng dụng sau.');
    } else { await SecureStore.deleteItemAsync('lc_biometric_lock'); setBiometricEnabled(false); setNotice('Đã tắt khóa sinh trắc học.'); }
  };
  const unlockApp = async () => { const result = await LocalAuthentication.authenticateAsync({ promptMessage:'Mở khóa LoveCare' }); if (result.success) setLocked(false); };

  const toggleHabit = async (id) => {
    const next = habits.map(h => h.id === id ? { ...h, done: !h.done, day:todayKey() } : h);
    await persistHabits(next);
  };
  const saveMood = async () => {
    if (!moodNote.trim()) { setNotice('Hãy ghi một vài dòng về cảm xúc hôm nay.'); return; }
    await persistWellness([{id:String(Date.now()),type:'mood',mood,note:moodNote.trim(),created_at:new Date().toISOString()}, ...wellness]);
    setMoodNote(''); setNotice('Đã lưu nhật ký cảm xúc trên thiết bị.');
  };
  const addWellnessItem = async (type, title, detail) => {
    if (!title.trim()) { setNotice('Vui lòng nhập nội dung trước khi lưu.'); return; }
    await persistWellness([{id:String(Date.now()),type,title:title.trim(),detail:(detail||'').trim(),created_at:new Date().toISOString()}, ...wellness]);
    if (type === 'medicine') { setMedicineName(''); setMedicineDose(''); }
    if (type === 'appointment') { setAppointmentText(''); setAppointmentDate(''); }
    setNotice(type === 'medicine' ? 'Đã lưu thuốc vào tủ thuốc.' : 'Đã lưu lịch hẹn.');
  };
  const exportBackup = async () => {
    try {
      const payload = { app:'LoveCare', version:2, exportedAt:new Date().toISOString(), logs, reminders, habits, wellness };
      await Share.share({ title:'Sao lưu LoveCare', message:JSON.stringify(payload, null, 2) });
    } catch { setNotice('Không thể mở chức năng chia sẻ bản sao lưu.'); }
  };
  const importBackup = async () => {
    try {
      const data = JSON.parse(backupText);
      if (data.app !== 'LoveCare' || !Array.isArray(data.logs) || !Array.isArray(data.reminders)) throw new Error('Định dạng không hợp lệ');
      const nextHabits = Array.isArray(data.habits) ? data.habits.map(x=>({...x,day:todayKey()})) : habits;
      const nextReminders = data.reminders.map(x=>({...x,enabled:false,notificationId:null}));
      const nextWellness = Array.isArray(data.wellness) ? data.wellness : [];
      await AsyncStorage.multiSet([['lc_logs',JSON.stringify(data.logs)],['lc_reminders',JSON.stringify(nextReminders)],['lc_habits',JSON.stringify(nextHabits)],['lc_wellness',JSON.stringify(nextWellness)]]);
      setLogs(data.logs); setReminders(nextReminders); setHabits(nextHabits); setWellness(nextWellness); setBackupText('');
      setNotice('Đã khôi phục dữ liệu. Các lịch nhắc đã tạm tắt để tránh ID thông báo không hợp lệ; hãy bật lại từng lịch cần dùng.');
    } catch { setNotice('Không thể khôi phục: nội dung JSON không đúng định dạng LoveCare.'); }
  };

  const clearLocalData = () => Alert.alert(
    'Xóa toàn bộ dữ liệu?',
    'Thao tác này sẽ xóa nhật ký sức khỏe và lời nhắc trên thiết bị. Không thể hoàn tác.',
    [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa dữ liệu', style: 'destructive', onPress: async () => {
        try {
          for (const item of reminders) {
            if (item.notificationId) {
              try { await Notifications.cancelScheduledNotificationAsync(item.notificationId); } catch {}
            }
          }
          await AsyncStorage.multiRemove(['lc_logs', 'lc_reminders', 'lc_habits', 'lc_wellness']);
          setLogs([]);
          setReminders([]); setWellness([]);
          setHabits(defaultHabits());
          setHealth(emptyHealth);
          setNotice('Đã xóa dữ liệu LoveCare trên thiết bị.');
        } catch { setNotice('Không thể xóa dữ liệu. Vui lòng thử lại.'); }
      } },
    ]
  );

  const latest = logs[0] || {};
  const bmi = latest.weight && latest.height ? (Number(latest.weight) / Math.pow(Number(latest.height) / 100, 2)).toFixed(1) : '--';
  const last7 = logs.filter(x => Date.now() - new Date(x.created_at).getTime() <= 7 * 86400000).length;
  const waterToday = logs.filter(x => new Date(x.created_at).toDateString() === new Date().toDateString()).reduce((sum, x) => sum + Number(x.water || 0), 0);
  const weightTrend = logs.filter(x => Number(x.weight) > 0 && Date.now() - new Date(x.created_at).getTime() <= trendRange * 86400000).slice(0, trendRange === 7 ? 7 : 30).reverse();
  const healthFlags = [];
  if (Number(latest.sys) >= 140 || Number(latest.dia) >= 90) healthFlags.push('Huyết áp vừa ghi nhận cao hơn ngưỡng tham khảo thông dụng.');
  if (Number(latest.heart) > 100 || (Number(latest.heart) > 0 && Number(latest.heart) < 50)) healthFlags.push('Nhịp tim vừa ghi nhận nằm ngoài khoảng tham khảo thường gặp khi nghỉ ngơi.');
  const dateLabel = new Date().toLocaleDateString('vi-VN');
  const metricLog = (item) => `${item.heart || item.heart_rate || '--'} bpm  ·  ${item.sys || item.systolic || '--'}/${item.dia || item.diastolic || '--'} mmHg`;

  if (locked) return <SafeAreaView style={[s.safe,{justifyContent:'center',padding:28}]}><StatusBar barStyle="light-content" backgroundColor="#07172D"/><View style={s.center}><View style={s.brandIcon}><Ionicons name="lock-closed" size={25} color="#FFFFFF"/></View><Text style={s.brand}>LoveCare đang khóa</Text><Text style={s.muted}>Xác thực sinh trắc học để xem dữ liệu riêng tư trên thiết bị.</Text><Button title="Mở khóa LoveCare" onPress={unlockApp}/></View></SafeAreaView>;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#07172D" />
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <View style={s.top}>
          <View style={s.brandIcon}><Ionicons name="heart" size={22} color="#FFFFFF" /></View>
          <View style={{ flex: 1 }}><Text style={s.brand}>LoveCare</Text><Text style={s.subBrand}>Quan tâm từ những điều nhỏ nhất</Text></View>
          <View style={s.status}><Text style={s.statusText}>OFFLINE</Text></View>
        </View>

        <View style={s.hero}>
          <View style={{ flex: 1 }}><Text style={s.eyebrow}>LOVECARE · HEALTH & TOGETHERNESS</Text><Text style={s.heroTitle}>Chăm sóc sức khỏe,{ '\n' }<Text style={{ color: BLUE }}>bằng cả yêu thương.</Text></Text><Text style={s.muted}>Theo dõi sức khỏe riêng tư ngay trên thiết bị.</Text></View>
          <Ionicons name="heart" size={55} color="#70C9FF" />
        </View>

        <View style={s.tabs}>{tabs.map(t => <Pressable key={t.id} onPress={() => { setTab(t.id); setNotice(''); }} style={[s.tab, tab === t.id && s.tabActive]}><Ionicons name={t.icon} size={18} color={tab === t.id ? BLUE : '#9AB5D2'} /><Text style={[s.tabText, tab === t.id && { color: BLUE }]}>{t.label}</Text></Pressable>)}</View>

        {tab === 'home' && <>
          <Section title="Tổng quan hôm nay" subtitle="Các chỉ số sức khỏe gần nhất của bạn." right={dateLabel} />
          <View style={s.metricGrid}>
            <Metric icon="heart" label="Nhịp tim" value={latest.heart || '--'} unit="bpm" />
            <Metric icon="pulse" label="Huyết áp" value={latest.sys && latest.dia ? `${latest.sys}/${latest.dia}` : '--'} unit="mmHg" />
            <Metric icon="scale-outline" label="Cân nặng" value={latest.weight || '--'} unit="kg" />
            <Metric icon="moon" label="Giấc ngủ" value={latest.sleep || '--'} unit="giờ" />
            <Metric icon="water" label="Nước hôm nay" value={waterToday ? (waterToday / 1000).toFixed(1) : '--'} unit="lít" />
            <Metric icon="body" label="BMI tham khảo" value={bmi} unit="kg/m²" />
          </View>
          <Card style={s.messageCard}><Text style={{ fontSize: 26 }}>💌</Text><View style={{ flex: 1 }}><Text style={s.cardTitle}>Một lời nhắn dành cho người thương</Text><Text style={s.muted}>Nhớ uống đủ nước, ăn uống đầy đủ và dành thời gian nghỉ ngơi nhé!</Text></View></Card>
          <Button title="＋  Cập nhật sức khỏe" onPress={() => setTab('health')} />
          <Card><Text style={s.cardTitle}>Tiến độ theo dõi</Text><Text style={s.muted}>Bạn có {last7} bản ghi trong 7 ngày gần đây. Nước đã ghi nhận hôm nay: {waterToday} ml.</Text><Text style={s.tiny}>BMI là phép tính tham khảo từ chiều cao và cân nặng đã nhập, không phải chẩn đoán. LoveCare không tự đo sức khỏe.</Text></Card>
          {!!healthFlags.length && <Card><Text style={s.cardTitle}>Chỉ số cần chú ý</Text>{healthFlags.map((f, i) => <Text key={i} style={s.muted}>• {f}</Text>)}<Text style={s.tiny}>Hãy nghỉ ngơi và đo lại đúng cách. Một lần đo đơn lẻ không đủ để kết luận bệnh. Nếu có triệu chứng bất thường hoặc lo ngại, hãy liên hệ nhân viên y tế.</Text></Card>}
          <Card><Text style={s.cardTitle}>Xu hướng cân nặng</Text><View style={s.presetWrap}>{[{n:'7 ngày',v:7},{n:'30 ngày',v:30},{n:'1 năm',v:365}].map(x=><Pressable key={x.v} onPress={()=>setTrendRange(x.v)} style={[s.preset,trendRange===x.v&&{borderColor:BLUE}]}><Text style={s.presetText}>{x.n}</Text></Pressable>)}</View>{weightTrend.length < 2 ? <Text style={s.muted}>Cần ít nhất hai lần ghi cân nặng để hiển thị xu hướng.</Text> : <View style={s.trendRow}>{weightTrend.map((x, i) => { const vals = weightTrend.map(v => Number(v.weight)); const lo = Math.min(...vals); const hi = Math.max(...vals); const h = hi === lo ? 34 : 18 + ((Number(x.weight) - lo) / (hi - lo)) * 48; return <View key={x.id || i} style={s.trendItem}><View style={[s.trendBar, { height: h }]} /><Text style={s.trendValue}>{x.weight}</Text><Text style={s.trendDate}>{new Date(x.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</Text></View>; })}</View>}</Card>
          <Text style={s.tiny}>LoveCare hỗ trợ ghi chép thói quen, không thay thế thiết bị đo hoặc tư vấn y tế.</Text>
        </>}

        {tab === 'health' && <>
          <Section title="Nhật ký sức khỏe" subtitle="Nhập chỉ số bạn tự đo hoặc ghi nhận." />
          <Card>
            <View style={s.fieldGrid}>
              <Field label="Nhịp tim (bpm)" value={health.heart} onChangeText={v => setHealth({ ...health, heart: v })} keyboardType="decimal-pad" />
              <Field label="Huyết áp tâm thu" value={health.sys} onChangeText={v => setHealth({ ...health, sys: v })} keyboardType="decimal-pad" />
              <Field label="Huyết áp tâm trương" value={health.dia} onChangeText={v => setHealth({ ...health, dia: v })} keyboardType="decimal-pad" />
              <Field label="Cân nặng (kg)" value={health.weight} onChangeText={v => setHealth({ ...health, weight: v })} keyboardType="decimal-pad" />
              <Field label="Chiều cao (cm)" value={health.height} onChangeText={v => setHealth({ ...health, height: v })} keyboardType="decimal-pad" />
              <Field label="Nước uống (ml)" value={health.water} onChangeText={v => setHealth({ ...health, water: v })} keyboardType="decimal-pad" />
              <Field label="Giấc ngủ (giờ)" value={health.sleep} onChangeText={v => setHealth({ ...health, sleep: v })} keyboardType="decimal-pad" />
              <Field label="Triệu chứng / ghi chú" value={health.note} onChangeText={v => setHealth({ ...health, note: v })} placeholder="Ghi chú cảm nhận, triệu chứng..." />
            </View>
            <Button title="Lưu nhật ký" onPress={saveHealth} />
          </Card>
          <Section title="Lịch sử gần đây" right={`${logs.length} bản ghi`} />
          {logs.length === 0 ? <Empty text="Chưa có nhật ký nào. Hãy thêm chỉ số đầu tiên." /> : logs.slice(0, 30).map(item => <View key={item.id} style={s.listRow}><View style={s.roundIcon}><Ionicons name="pulse" size={18} color={BLUE} /></View><View style={{ flex: 1 }}><Text style={s.rowTitle}>Nhật ký sức khỏe</Text><Text style={s.muted}>{new Date(item.created_at).toLocaleString('vi-VN')}</Text><Text style={s.tiny}>{metricLog(item)}</Text><Text style={s.tiny}>Cân nặng: {item.weight || '--'} kg · Cao: {item.height || '--'} cm · Ngủ: {item.sleep || '--'} giờ · Nước: {item.water || '--'} ml</Text>{!!item.note&&<Text style={s.tiny}>Ghi chú: {item.note}</Text>}</View><Pressable onPress={() => Alert.alert('Xóa nhật ký?', 'Bản ghi này sẽ bị xóa khỏi thiết bị.', [{ text: 'Hủy', style: 'cancel' }, { text: 'Xóa', style: 'destructive', onPress: async () => {
            await persistLogs(logs.filter(x => x.id !== item.id));
          } }])}><Ionicons name="trash-outline" size={19} color="#A7BED6" /></Pressable></View>)}
        </>}

        {tab === 'reminders' && <>
          <Section title="Nhắc nhở yêu thương" subtitle="Thông báo lặp lại mỗi ngày theo giờ đã chọn." />
          <Card>
            <Text style={s.label}>Gợi ý nhanh</Text><View style={s.presetWrap}>{reminderPresets.map(v => <Pressable key={v} onPress={() => setRemText(v)} style={s.preset}><Text style={s.presetText}>{v}</Text></Pressable>)}</View>
            <Field label="Nội dung" value={remText} onChangeText={setRemText} placeholder="Ví dụ: Nhớ uống nước nhé ❤️" />
            <Field label="Thời gian (HH:MM)" value={remTime} onChangeText={setRemTime} placeholder="08:00" keyboardType="numbers-and-punctuation" />
            <Button title="＋  Thêm nhắc nhở" onPress={addReminder} />
            <Text style={s.tiny}>Quyền thông báo: {notificationPermission === 'granted' ? 'Đã cấp' : 'Chưa cấp hoặc chưa xác định'}. Lịch nhắc lặp lại mỗi ngày theo giờ đã chọn và chỉ lưu trên thiết bị này.</Text><Button title="Gửi thử thông báo" secondary onPress={async () => { try { const p = await Notifications.requestPermissionsAsync(); setNotificationPermission(p.status); if (p.status !== 'granted') { setNotice('Bạn cần cấp quyền thông báo trong cài đặt điện thoại.'); return; } await Notifications.scheduleNotificationAsync({ content: { title: 'LoveCare 💙', body: 'Thông báo đang hoạt động tốt!', sound: true }, trigger: null }); setNotice('Đã gửi thông báo thử.'); } catch { setNotice('Không gửi được thông báo thử trên thiết bị này.'); } }} />
          </Card>
          {reminders.length === 0 ? <Empty text="Chưa có nhắc nhở nào." /> : reminders.map(r => <View key={r.id} style={s.listRow}><View style={s.roundIcon}><Ionicons name="alarm" size={18} color={BLUE} /></View><View style={{ flex: 1 }}><Text style={s.rowTitle}>{r.text}</Text><Text style={s.muted}>{r.time} · {r.enabled ? 'Đang bật hằng ngày' : 'Đang tắt'}</Text></View><Switch value={!!r.enabled} onValueChange={() => toggleReminder(r)} trackColor={{ true: '#258BE5' }} /><Pressable onPress={() => deleteReminder(r)}><Ionicons name="trash-outline" size={20} color="#A7BED6" /></Pressable></View>)}
        </>}

        {tab === 'extras' && <>
          <Section title="Thói quen mỗi ngày" subtitle="Đánh dấu những việc bạn đã hoàn thành hôm nay." right={`${habits.filter(h=>h.done).length}/${habits.length}`} />
          <Card>
            {habits.map(h => <View key={h.id} style={s.listRow}><Text style={{fontSize:22}}>{h.icon}</Text><Text style={[s.rowTitle,{flex:1}]}>{h.name}</Text><Switch value={!!h.done} onValueChange={()=>toggleHabit(h.id)} trackColor={{true:'#258BE5'}} /></View>)}
            <Text style={s.tiny}>Tiến độ được lưu cục bộ. Bạn có thể bỏ đánh dấu khi sang ngày mới.</Text>
          </Card>
          <Section title="Nhật ký cảm xúc" subtitle="Ghi lại tâm trạng và điều bạn muốn nhớ." />
          <Card>
            <View style={s.presetWrap}>{['😊','😌','🥰','😐','😔','😣'].map(v=><Pressable key={v} onPress={()=>setMood(v)} style={[s.preset,mood===v&&{borderColor:BLUE}]}><Text style={{fontSize:22}}>{v}</Text></Pressable>)}</View>
            <Field label="Ghi chú hôm nay" value={moodNote} onChangeText={setMoodNote} placeholder="Hôm nay mình cảm thấy..." multiline />
            <Button title="Lưu tâm trạng" onPress={saveMood} />
          </Card>
          <Section title="Tủ thuốc cá nhân" subtitle="Ghi lại thuốc và liều dùng theo hướng dẫn của nhân viên y tế." />
          <Card>
            <Field label="Tên thuốc" value={medicineName} onChangeText={setMedicineName} placeholder="Tên thuốc" />
            <Field label="Liều dùng / ghi chú" value={medicineDose} onChangeText={setMedicineDose} placeholder="Ví dụ: theo đơn bác sĩ" />
            <Button title="＋ Thêm vào tủ thuốc" onPress={()=>addWellnessItem('medicine',medicineName,medicineDose)} />
            {wellness.filter(x=>x.type==='medicine').map(x=><View key={x.id} style={s.listRow}><View style={{flex:1}}><Text style={s.rowTitle}>💊 {x.title}</Text><Text style={s.muted}>{x.detail||'Chưa có ghi chú'}</Text></View><Pressable onPress={()=>persistWellness(wellness.filter(y=>y.id!==x.id))}><Ionicons name="trash-outline" size={18} color="#A7BED6" /></Pressable></View>)}
          </Card>
          <Section title="Lịch khám / cuộc hẹn" subtitle="Lưu lịch hẹn ngay trên máy; tạo nhắc giờ riêng ở mục Nhắc nhở." />
          <Card>
            <Field label="Nội dung" value={appointmentText} onChangeText={setAppointmentText} placeholder="Ví dụ: Tái khám" />
            <Field label="Ngày / giờ" value={appointmentDate} onChangeText={setAppointmentDate} placeholder="Ví dụ: 15/01/2027 - 09:00" />
            <Button title="＋ Lưu lịch hẹn" onPress={()=>addWellnessItem('appointment',appointmentText,appointmentDate)} />
            {wellness.filter(x=>x.type==='appointment').map(x=><View key={x.id} style={s.listRow}><View style={{flex:1}}><Text style={s.rowTitle}>📅 {x.title}</Text><Text style={s.muted}>{x.detail}</Text></View><Pressable onPress={()=>persistWellness(wellness.filter(y=>y.id!==x.id))}><Ionicons name="trash-outline" size={18} color="#A7BED6" /></Pressable></View>)}
          </Card>
          <Section title="Nhật ký gần đây" right={`${wellness.filter(x=>x.type==='mood').length} tâm trạng`} />
          {wellness.filter(x=>x.type==='mood').slice(0,8).map(x=><View key={x.id} style={s.listRow}><Text style={{fontSize:22}}>{x.mood}</Text><View style={{flex:1}}><Text style={s.rowTitle}>{x.note}</Text><Text style={s.muted}>{new Date(x.created_at).toLocaleString('vi-VN')}</Text></View></View>)}
          {wellness.filter(x=>x.type==='mood').length===0&&<Empty text="Chưa có nhật ký cảm xúc."/>}
        </>}

        {tab === 'settings' && <>
          <Section title="Chế độ riêng tư offline" subtitle="LoveCare hoạt động độc lập, không cần tài khoản hoặc kết nối Internet." />
          <Card>
            <View style={s.privacyRow}>
              <View style={s.roundIcon}><Ionicons name="phone-portrait-outline" size={19} color={BLUE} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>Lưu trữ trên điện thoại</Text>
                <Text style={s.muted}>Nhật ký sức khỏe và lời nhắc chỉ được lưu trong bộ nhớ ứng dụng trên thiết bị này.</Text>
              </View>
              <Ionicons name="checkmark-circle" size={21} color="#68D6A0" />
            </View>
            <View style={s.privacyRow}>
              <View style={s.roundIcon}><Ionicons name="cloud-offline-outline" size={19} color={BLUE} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>Không tài khoản, không máy chủ</Text>
                <Text style={s.muted}>Không có đăng nhập, đăng ký, đồng bộ đám mây hoặc ghép đôi trực tuyến.</Text>
              </View>
            </View>
            <View style={s.privacyRow}>
              <View style={s.roundIcon}><Ionicons name="notifications-outline" size={19} color={BLUE} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>Thông báo cục bộ</Text>
                <Text style={s.muted}>Lời nhắc được hệ điều hành lên lịch ngay trên điện thoại. Cần cấp quyền thông báo để nhận nhắc nhở.</Text>
              </View>
            </View>
          </Card>
          <Card>
            <View style={s.switchRow}><View style={{flex:1}}><Text style={s.cardTitle}>Khóa sinh trắc học</Text><Text style={s.muted}>Yêu cầu vân tay / Face ID khi mở ứng dụng. Cần thiết lập sinh trắc học trong điện thoại trước.</Text></View><Switch value={biometricEnabled} onValueChange={toggleBiometric} trackColor={{true:'#258BE5'}}/></View>
          </Card>
          <Card>
            <Text style={s.cardTitle}>Sao lưu và khôi phục ngoại tuyến</Text>
            <Text style={s.muted}>Xuất dữ liệu thành văn bản JSON để bạn tự lưu ở nơi an toàn. LoveCare không tự gửi dữ liệu đi đâu.</Text>
            <Button title="Xuất bản sao lưu" onPress={exportBackup} />
            <Field label="Dán nội dung JSON bản sao lưu để khôi phục" value={backupText} onChangeText={setBackupText} multiline placeholder="Dán toàn bộ nội dung JSON tại đây" />
            <Button title="Khôi phục từ JSON" secondary onPress={()=>Alert.alert('Khôi phục dữ liệu?', 'Dữ liệu hiện tại sẽ được thay thế bằng nội dung bản sao lưu.', [{text:'Hủy',style:'cancel'},{text:'Khôi phục',onPress:importBackup}])} />
          </Card>
          <Card>
            <Text style={s.cardTitle}>Quản lý dữ liệu</Text>
            <Text style={s.muted}>Hiện có {logs.length} nhật ký sức khỏe, {reminders.length} lời nhắc và {wellness.length} mục nhật ký khác trên thiết bị.</Text>
            <Button title="Xóa toàn bộ dữ liệu trên máy" secondary onPress={clearLocalData} />
          </Card>
          <Text style={s.tiny}>Lưu ý: gỡ cài đặt ứng dụng hoặc xóa dữ liệu ứng dụng trong cài đặt điện thoại có thể làm mất dữ liệu chưa sao lưu.</Text>
        </>}

        {!!notice && <Pressable onPress={() => setNotice('')} style={s.notice}><Text style={s.noticeText}>{notice}</Text></Pressable>}
        <Text style={s.footer}>LoveCare ♥  ·  Offline trên thiết bị của bạn.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Card({ children, style }) { return <View style={[s.card, style]}>{children}</View>; }
function Field({ label, ...props }) { return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput {...props} placeholderTextColor="#6F8EAD" style={s.input} /></View>; }
function Button({ title, onPress, secondary, disabled }) { return <Pressable disabled={disabled} onPress={onPress} style={[s.button, secondary && s.buttonSecondary, disabled && { opacity: 0.5 }]}><Text style={[s.buttonText, secondary && { color: '#B9DFFF' }]}>{title}</Text></Pressable>; }
function Section({ title, subtitle, right }) { return <View style={s.section}><View style={{ flex: 1 }}><Text style={s.sectionTitle}>{title}</Text>{!!subtitle && <Text style={s.muted}>{subtitle}</Text>}</View>{!!right && <Text style={s.muted}>{right}</Text>}</View>; }
function Metric({ icon, label, value, unit }) { return <View style={s.metric}><Ionicons name={icon} size={19} color={BLUE} /><Text style={s.metricLabel}>{label}</Text><Text style={s.metricValue}>{value}</Text><Text style={s.muted}>{unit}</Text></View>; }
function Empty({ text }) { return <View style={s.empty}><Text style={s.muted}>{text}</Text></View>; }

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#07172D' }, page: { padding: 17, paddingBottom: 42 }, top: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 17 }, brandIcon: { width: 43, height: 43, borderRadius: 15, backgroundColor: '#2788E8', alignItems: 'center', justifyContent: 'center' }, brand: { color: '#F1F7FF', fontSize: 21, fontWeight: '800' }, subBrand: { color: '#91AAC5', fontSize: 10 }, status: { borderWidth: 1, borderColor: '#315A7E', borderRadius: 30, paddingHorizontal: 9, paddingVertical: 6 }, statusText: { color: '#8CCAFF', fontSize: 9 },
  card: { backgroundColor: 'rgba(30,75,116,0.45)', borderColor: 'rgba(151,198,237,0.18)', borderWidth: 1, borderRadius: 21, padding: 16, marginBottom: 12 }, cardTitle: { color: '#EAF4FF', fontSize: 15, fontWeight: '700', marginBottom: 5 }, muted: { color: '#9BB5D0', fontSize: 11, lineHeight: 17 }, tiny: { color: '#809DBB', fontSize: 10, lineHeight: 15, marginTop: 5 }, button: { flex: 1, minHeight: 45, paddingHorizontal: 13, borderRadius: 13, backgroundColor: '#2788E8', alignItems: 'center', justifyContent: 'center', marginTop: 8 }, buttonSecondary: { backgroundColor: '#173B5E', borderColor: '#355D80', borderWidth: 1 }, buttonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  field: { flex: 1, gap: 6, marginBottom: 10 }, label: { color: '#C7DCF1', fontSize: 11 }, input: { color: '#FFFFFF', backgroundColor: '#0A2038', borderWidth: 1, borderColor: '#355776', borderRadius: 12, paddingHorizontal: 12, paddingVertical: Platform.OS === 'ios' ? 12 : 9, fontSize: 13 }, hero: { borderRadius: 22, borderWidth: 1, borderColor: 'rgba(151,198,237,0.2)', backgroundColor: 'rgba(43,113,170,0.23)', padding: 19, flexDirection: 'row', alignItems: 'center', marginBottom: 15 }, eyebrow: { color: '#77BFFF', fontSize: 8, letterSpacing: 1.1, fontWeight: '700' }, heroTitle: { color: '#F0F7FF', fontSize: 24, fontWeight: '800', lineHeight: 31, marginVertical: 10 }, tabs: { flexDirection: 'row', backgroundColor: '#061426', borderRadius: 15, padding: 4, gap: 3, marginBottom: 18 }, tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderRadius: 11, gap: 3 }, tabActive: { backgroundColor: '#173B5F' }, tabText: { color: '#9AB5D2', fontSize: 9 }, section: { flexDirection: 'row', alignItems: 'center', marginTop: 6, marginBottom: 12, gap: 8 }, sectionTitle: { color: '#F0F7FF', fontSize: 17, fontWeight: '700', marginBottom: 3 }, metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 12 }, metric: { width: '48%', flexGrow: 1, minWidth: '45%', borderRadius: 16, backgroundColor: '#102B49', borderWidth: 1, borderColor: '#254969', padding: 13, gap: 5 }, metricLabel: { color: '#A1BAD4', fontSize: 10 }, metricValue: { color: '#F3F8FF', fontSize: 22, fontWeight: '800' }, messageCard: { flexDirection: 'row', alignItems: 'center', gap: 12 }, fieldGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 }, trendRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', minHeight: 100, paddingTop: 12 }, trendItem: { alignItems: 'center', justifyContent: 'flex-end', flex: 1, gap: 4 }, trendBar: { width: 16, borderRadius: 7, backgroundColor: '#55B9F5', minHeight: 8 }, trendValue: { color: '#EAF4FF', fontSize: 9 }, trendDate: { color: '#8EAAC7', fontSize: 8 }, presetWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8, marginBottom: 12 }, preset: { backgroundColor: '#173B5E', borderWidth: 1, borderColor: '#355D80', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 18 }, presetText: { color: '#B9DFFF', fontSize: 10 }, listRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#25425E' }, roundIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#173E61', alignItems: 'center', justifyContent: 'center' }, rowTitle: { color: '#E8F3FF', fontSize: 12, fontWeight: '600' }, tag: { color: '#8CCAFF', fontSize: 10, backgroundColor: '#173B5E', padding: 7, borderRadius: 10 }, empty: { padding: 24, alignItems: 'center' }, center: { alignItems: 'center', gap: 8 }, inviteCode: { color: '#7CCBFF', fontSize: 27, fontWeight: '800', letterSpacing: 3, marginVertical: 4 }, privacyRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#25425E' }, switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 9, borderBottomColor: '#294B6A', borderBottomWidth: 1 }, switchText: { color: '#C7DCF1', fontSize: 11, flex: 1 }, notice: { marginTop: 8, padding: 12, backgroundColor: '#12385A', borderRadius: 12, borderWidth: 1, borderColor: '#35668F' }, noticeText: { color: '#A8D9FF', fontSize: 11, lineHeight: 17 }, footer: { textAlign: 'center', color: '#7794B3', fontSize: 10, paddingTop: 22 }
});
