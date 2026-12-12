import {
  ref,
  get,
  set,
  update,
  push,
  remove,
  serverTimestamp,
} from 'firebase/database';
import { db } from '../firebase/config';
import { sanitizeText } from '../utils/validators';
import {
  DEFAULT_SCHOOL_INFO,
  DEFAULT_HOMEPAGE,
  DEFAULT_ABOUT_DATA,
  DEFAULT_ADMISSIONS_DATA,
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_NEWS,
  DEFAULT_EVENTS,
  DEFAULT_TEACHERS,
  DEFAULT_ACADEMICS,
  DEFAULT_FACILITIES,
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_TESTIMONIALS,
} from '../utils/defaultSchoolData';

/**
 * Fetch a single node snapshot once
 */
export async function getNodeOnce(path) {
  const snapshot = await get(ref(db, path));
  return snapshot.exists() ? snapshot.val() : null;
}

/**
 * Overwrite a singleton object node (e.g., schoolInfo, homepage, about, admissions, websiteSettings)
 */
export async function setNodeData(path, payload) {
  await set(ref(db, path), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Partially update fields on a singleton node
 */
export async function updateNodeData(path, partialPayload) {
  await update(ref(db, path), {
    ...partialPayload,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Push a new record into a list node (e.g., news, events, teachers, gallery, testimonials)
 */
export async function createListItem(collectionPath, itemData) {
  const listRef = ref(db, collectionPath);
  const newRef = push(listRef);
  await set(newRef, {
    ...itemData,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  return newRef.key;
}

/**
 * Update an existing record inside a list node
 */
export async function updateListItem(collectionPath, id, itemData) {
  await update(ref(db, `${collectionPath}/${id}`), {
    ...itemData,
    updatedAt: Date.now(),
  });
}

/**
 * Delete a record from a list node
 */
export async function deleteListItem(collectionPath, id) {
  await remove(ref(db, `${collectionPath}/${id}`));
}

/**
 * Public submission for Contact Form & Admission Inquiry Form
 */
export async function submitContactOrAdmission(payload) {
  const cleanRecord = {
    type: payload.type === 'admission_inquiry' ? 'admission_inquiry' : 'general_contact',
    name: sanitizeText(payload.name || payload.parentName, 120),
    email: sanitizeText(payload.email, 150),
    phone: sanitizeText(payload.phone, 40),
    subject: sanitizeText(
      payload.subject ||
        (payload.type === 'admission_inquiry'
          ? `Admission Inquiry — ${payload.levelApplying || 'Nursery/Primary'}`
          : 'General Inquiry'),
      160
    ),
    childName: sanitizeText(payload.childName || '', 120),
    levelApplying: sanitizeText(payload.levelApplying || '', 60),
    message: sanitizeText(payload.message || payload.notes || '', 2500),
    read: false,
    createdAt: Date.now(),
  };

  const messagesRef = ref(db, 'contactMessages');
  const newMsgRef = push(messagesRef);
  await set(newMsgRef, cleanRecord);
  return newMsgRef.key;
}

/**
 * Helper to convert array defaults into keyed Firebase objects
 */
function arrayToKeyedObject(items) {
  const obj = {};
  items.forEach((item) => {
    const key = item.id || `item_${Math.random().toString(36).slice(2, 9)}`;
    obj[key] = { ...item, id: key };
  });
  return obj;
}

/**
 * Seeds default The Bright Future School content into Firebase Realtime Database if empty
 */
export async function seedDatabaseIfEmpty() {
  const existingSchool = await getNodeOnce('schoolInfo');
  if (existingSchool) return false;

  await set(ref(db, '/'), {
    schoolInfo: DEFAULT_SCHOOL_INFO,
    homepage: DEFAULT_HOMEPAGE,
    about: DEFAULT_ABOUT_DATA,
    admissions: DEFAULT_ADMISSIONS_DATA,
    announcements: arrayToKeyedObject(DEFAULT_ANNOUNCEMENTS),
    news: arrayToKeyedObject(DEFAULT_NEWS),
    events: arrayToKeyedObject(DEFAULT_EVENTS),
    teachers: arrayToKeyedObject(DEFAULT_TEACHERS),
    academics: arrayToKeyedObject(DEFAULT_ACADEMICS),
    facilities: arrayToKeyedObject(DEFAULT_FACILITIES),
    gallery: arrayToKeyedObject(DEFAULT_GALLERY_ITEMS),
    testimonials: arrayToKeyedObject(DEFAULT_TESTIMONIALS),
    websiteSettings: {
      admissionsOpen: true,
      academicYear: '2026–2027',
      showAnnouncements: true,
    },
  });

  return true;
}