import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const IDS_KEY = 'rafiq.notifications.scheduledIds';
Notifications.setNotificationHandler({handleNotification: async () => ({shouldShowAlert:true, shouldShowBanner:true, shouldShowList:true, shouldPlaySound:false, shouldSetBadge:false})});

async function clearScheduled(key) {
  const raw = await AsyncStorage.getItem(IDS_KEY);
  const map = raw ? JSON.parse(raw) : {};
  const ids = map[key] || [];
  await Promise.all(ids.map(id => Notifications.cancelScheduledNotificationAsync(id).catch(()=>{})));
  delete map[key];
  await AsyncStorage.setItem(IDS_KEY, JSON.stringify(map));
}
async function remember(key, ids) {
  const raw = await AsyncStorage.getItem(IDS_KEY);
  const map = raw ? JSON.parse(raw) : {};
  map[key] = ids;
  await AsyncStorage.setItem(IDS_KEY, JSON.stringify(map));
}
async function permission() {
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default',{name:'Rafiq reminders',importance:Notifications.AndroidImportance?.DEFAULT||3});
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return !!asked.granted;
}

export async function setWellbeingReminder(enabled) {
  await clearScheduled('wellbeing');
  if (!enabled) return {enabled:false};
  if (!(await permission())) return {enabled:false, denied:true};
  const id = await Notifications.scheduleNotificationAsync({content:{title:'A little check-in with yourself',body:'Take a moment to notice how you are feeling. There is no right or wrong answer.',data:{screen:'Check-in'}},trigger:Notifications.SchedulableTriggerInputTypes?.DAILY ? {type:Notifications.SchedulableTriggerInputTypes.DAILY,hour:20,minute:0} : {hour:20,minute:0,repeats:true}});
  await remember('wellbeing',[id]);
  return {enabled:true};
}

export async function setStudyReminders(enabled) {
  await clearScheduled('study');
  if (!enabled) return {enabled:false};
  if (!(await permission())) return {enabled:false, denied:true};
  const ids=[];
  // Monday-Friday, 17:00 local time. These are gentle prompts, not deadline alerts.
  for (const weekday of [2,3,4,5,6]) {
    const id = await Notifications.scheduleNotificationAsync({content:{title:'Your study time, at your pace',body:'If it still fits your day, take a look at your planned study sessions.',data:{screen:'Academic'}},trigger:Notifications.SchedulableTriggerInputTypes?.WEEKLY ? {type:Notifications.SchedulableTriggerInputTypes.WEEKLY,weekday,hour:17,minute:0} : {weekday,hour:17,minute:0,repeats:true}});
    ids.push(id);
  }
  await remember('study',ids);
  return {enabled:true};
}

export async function cancelAllRafiqReminders() {
  await clearScheduled('wellbeing');
  await clearScheduled('study');
  await clearScheduled('deadlines');
}

export async function syncDeadlineReminders(tasks, enabled) {
  await clearScheduled('deadlines');
  if (!enabled) return {enabled:false};
  if (!(await permission())) return {enabled:false,denied:true};
  const now = new Date();
  const ids=[];
  for (const task of tasks.filter(t=>!t.done && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate||''))) {
    const due = new Date(`${task.dueDate}T08:00:00`);
    const reminder = new Date(due);
    if (due.toDateString() === now.toDateString()) reminder.setHours(8,0,0,0);
    else reminder.setDate(reminder.getDate()-1), reminder.setHours(18,0,0,0);
    if (reminder <= now) continue;
    const id = await Notifications.scheduleNotificationAsync({content:{title:`Deadline coming up: ${task.title}`,body:`Your ${task.type||'task'} for ${task.course||'General'} is due ${task.dueDate}. Take a look at your plan when you can.`,data:{screen:'Academic',taskId:task.id}},trigger:reminder});
    ids.push(id);
  }
  await remember('deadlines',ids);
  return {enabled:true,count:ids.length};
}
