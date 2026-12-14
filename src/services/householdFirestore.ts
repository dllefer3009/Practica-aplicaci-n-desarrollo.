import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { createInitialHouseholdState } from '../data/initialState';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ActivityEntry,
  BillReminder,
  ChoreTask,
  HouseholdSettings,
  HouseholdState,
  Member,
  RewardItem,
  ShoppingItem,
} from '../types';

function clampStr(value: string, maxLen: number, fallback: string): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `id-${Date.now()}`;
}

export async function ensureUserHousehold(user: User): Promise<string> {
  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const data = userSnap.data();
      const existingHouseholdId =
        typeof data.activeHouseholdId === 'string' ? data.activeHouseholdId : '';
      if (existingHouseholdId) {
        try {
          const hhSnap = await getDoc(doc(db, 'households', existingHouseholdId));
          if (hhSnap.exists()) {
            return existingHouseholdId;
          }
        } catch {
          // Household inaccessible or deleted; fall through to create a fresh one
        }
      }
    }

    const householdId = sanitizeId(`hh_${user.uid.slice(0, 16)}_${Date.now().toString(36)}`);
    const inviteCode = generateInviteCode();
    const initial = createInitialHouseholdState();
    const displayName = clampStr(
      user.displayName || user.email?.split('@')[0] || 'Organizador',
      80,
      'Organizador'
    );
    const email = clampStr(user.email || 'usuario@clickclean.app', 160, 'usuario@clickclean.app');

    // Batch 1: Create root household + owner access + private user profile atomically
    const batch1 = writeBatch(db);
    batch1.set(doc(db, 'households', householdId), {
      houseName: clampStr(initial.settings.houseName, 80, 'Mi hogar'),
      houseMode: initial.settings.houseMode,
      weeklyGoalPoints: initial.settings.weeklyGoalPoints,
      ownerId: user.uid,
      inviteCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'households', householdId, 'access', user.uid), {
      uid: user.uid,
      role: 'owner',
      inviteCode,
      joinedAt: serverTimestamp(),
    });
    if (userSnap.exists()) {
      batch1.update(userRef, {
        displayName,
        email,
        activeHouseholdId: householdId,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch1.set(userRef, {
        uid: user.uid,
        displayName,
        email,
        activeHouseholdId: householdId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch1.commit();

    // Batch 2: Seed starter household data once
    await seedHouseholdCollections(householdId, initial, displayName, user.photoURL || undefined);
    return householdId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

async function seedHouseholdCollections(
  householdId: string,
  initial: HouseholdState,
  organizerName?: string,
  organizerPhoto?: string
): Promise<void> {
  const batch = writeBatch(db);

  initial.members.forEach((m, index) => {
    const profileData: Record<string, unknown> = {
      name: index === 0 && organizerName ? clampStr(organizerName, 60, m.name) : m.name,
      roleLabel: m.roleLabel,
      points: m.points,
      weeklyPoints: m.weeklyPoints,
      completedCount: m.completedCount,
      streakDays: m.streakDays,
      updatedAt: serverTimestamp(),
    };
    const avatar = index === 0 && organizerPhoto ? organizerPhoto : m.avatarUrl;
    if (avatar && avatar.length <= 500) {
      profileData.avatarUrl = avatar;
    }
    batch.set(doc(db, 'households', householdId, 'profiles', m.id), profileData);
  });

  initial.tasks.forEach((t) => {
    const taskData: Record<string, unknown> = {
      title: clampStr(t.title, 140, 'Tarea'),
      room: t.room,
      category: t.category,
      assigneeId: t.assigneeId,
      dayOfWeek: t.dayOfWeek,
      frequency: t.frequency,
      points: t.points,
      estimatedMinutes: t.estimatedMinutes,
      status: t.status,
      autoRotate: t.autoRotate,
      updatedAt: serverTimestamp(),
    };
    if (t.lastCompletedAt) taskData.lastCompletedAt = t.lastCompletedAt;
    if (t.lastCompletedById) taskData.lastCompletedById = t.lastCompletedById;
    batch.set(doc(db, 'households', householdId, 'tasks', t.id), taskData);
  });

  initial.shopping.forEach((s) => {
    const itemData: Record<string, unknown> = {
      name: clampStr(s.name, 120, 'Producto'),
      quantity: clampStr(s.quantity, 60, '1 ud'),
      aisle: s.aisle,
      urgent: s.urgent,
      addedById: s.addedById,
      bought: s.bought,
      estimatedPrice: s.estimatedPrice,
      addedAt: s.addedAt,
      updatedAt: serverTimestamp(),
    };
    if (s.boughtById) itemData.boughtById = s.boughtById;
    batch.set(doc(db, 'households', householdId, 'shopping', s.id), itemData);
  });

  initial.bills.forEach((b) => {
    const billData: Record<string, unknown> = {
      title: clampStr(b.title, 140, 'Factura'),
      category: b.category,
      amount: b.amount,
      dueDate: b.dueDate,
      status: b.status,
      responsibleId: b.responsibleId,
      recurring: b.recurring,
      splitEqually: b.splitEqually,
      updatedAt: serverTimestamp(),
    };
    if (b.paidById) billData.paidById = b.paidById;
    if (b.paidAt) billData.paidAt = b.paidAt;
    if (b.notes) billData.notes = clampStr(b.notes, 300, '');
    batch.set(doc(db, 'households', householdId, 'bills', b.id), billData);
  });

  initial.rewards.forEach((r) => {
    batch.set(doc(db, 'households', householdId, 'rewards', r.id), {
      title: clampStr(r.title, 120, 'Recompensa'),
      description: clampStr(r.description, 240, 'Premio'),
      costPoints: r.costPoints,
      updatedAt: serverTimestamp(),
    });
  });

  initial.activity.forEach((a) => {
    batch.set(doc(db, 'households', householdId, 'activity', a.id), {
      timestamp: a.timestamp,
      memberId: a.memberId,
      type: a.type,
      summary: clampStr(a.summary, 240, 'Movimiento'),
      pointsDelta: a.pointsDelta,
      createdAt: serverTimestamp(),
    });
  });

  await batch.commit();
}

export async function joinHouseholdByInvite(
  user: User,
  rawHouseholdId: string,
  rawInviteCode: string
): Promise<string> {
  const householdId = sanitizeId(rawHouseholdId.trim());
  const inviteCode = rawInviteCode.trim().toUpperCase();
  const path = `households/${householdId}/access/${user.uid}`;
  try {
    const accessRef = doc(db, 'households', householdId, 'access', user.uid);
    const existingAccess = await getDoc(accessRef);
    if (!existingAccess.exists()) {
      await setDoc(accessRef, {
        uid: user.uid,
        role: 'member',
        inviteCode,
        joinedAt: serverTimestamp(),
      });
    }
    await updateDoc(doc(db, 'users', user.uid), {
      activeHouseholdId: householdId,
      updatedAt: serverTimestamp(),
    });
    return householdId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface HouseholdCollectionsSnapshot {
  settings?: HouseholdSettings;
  members?: Member[];
  tasks?: ChoreTask[];
  shopping?: ShoppingItem[];
  bills?: BillReminder[];
  rewards?: RewardItem[];
  activity?: ActivityEntry[];
}

export function subscribeToHousehold(
  householdId: string,
  onPatch: (patch: HouseholdCollectionsSnapshot) => void,
  onError: (err: Error) => void
): () => void {
  const unsubs: Array<() => void> = [];

  const handleListenerError = (op: OperationType, path: string) => (err: unknown) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  unsubs.push(
    onSnapshot(
      doc(db, 'households', householdId),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        onPatch({
          settings: {
            householdId,
            inviteCode: String(data.inviteCode || ''),
            houseName: String(data.houseName || 'Mi hogar'),
            houseMode: (data.houseMode as HouseholdSettings['houseMode']) || 'Piso compartido',
            weeklyGoalPoints: Number(data.weeklyGoalPoints || 120),
          },
        });
      },
      handleListenerError(OperationType.GET, `households/${householdId}`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'households', householdId, 'profiles'), limit(30)),
      (snap) => {
        const members: Member[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            roleLabel: String(data.roleLabel || 'Conviviente'),
            avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : undefined,
            points: Number(data.points || 0),
            weeklyPoints: Number(data.weeklyPoints || 0),
            completedCount: Number(data.completedCount || 0),
            streakDays: Number(data.streakDays || 0),
          };
        });
        onPatch({ members });
      },
      handleListenerError(OperationType.LIST, `households/${householdId}/profiles`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'households', householdId, 'tasks'), limit(100)),
      (snap) => {
        const tasks: ChoreTask[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            room: data.room,
            category: data.category,
            assigneeId: String(data.assigneeId || ''),
            dayOfWeek: Number(data.dayOfWeek ?? 0),
            frequency: data.frequency,
            points: Number(data.points || 15),
            estimatedMinutes: Number(data.estimatedMinutes || 15),
            status: data.status === 'done' ? 'done' : 'pending',
            autoRotate: Boolean(data.autoRotate),
            lastCompletedAt:
              typeof data.lastCompletedAt === 'string' ? data.lastCompletedAt : undefined,
            lastCompletedById:
              typeof data.lastCompletedById === 'string' ? data.lastCompletedById : undefined,
          };
        });
        onPatch({ tasks });
      },
      handleListenerError(OperationType.LIST, `households/${householdId}/tasks`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'households', householdId, 'shopping'), limit(100)),
      (snap) => {
        const shopping: ShoppingItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            quantity: String(data.quantity || '1 ud'),
            aisle: data.aisle,
            urgent: Boolean(data.urgent),
            addedById: String(data.addedById || ''),
            bought: Boolean(data.bought),
            boughtById: typeof data.boughtById === 'string' ? data.boughtById : undefined,
            estimatedPrice: Number(data.estimatedPrice || 0),
            addedAt: String(data.addedAt || new Date().toISOString()),
          };
        });
        onPatch({ shopping });
      },
      handleListenerError(OperationType.LIST, `households/${householdId}/shopping`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'households', householdId, 'bills'), limit(100)),
      (snap) => {
        const bills: BillReminder[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            category: data.category,
            amount: Number(data.amount || 0),
            dueDate: String(data.dueDate || ''),
            status: data.status === 'paid' ? 'paid' : 'pending',
            responsibleId: String(data.responsibleId || ''),
            paidById: typeof data.paidById === 'string' ? data.paidById : undefined,
            paidAt: typeof data.paidAt === 'string' ? data.paidAt : undefined,
            recurring: data.recurring,
            splitEqually: Boolean(data.splitEqually),
            notes: typeof data.notes === 'string' ? data.notes : undefined,
          };
        });
        onPatch({ bills });
      },
      handleListenerError(OperationType.LIST, `households/${householdId}/bills`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'households', householdId, 'rewards'), limit(50)),
      (snap) => {
        const rewards: RewardItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            description: String(data.description || ''),
            costPoints: Number(data.costPoints || 50),
          };
        });
        onPatch({ rewards });
      },
      handleListenerError(OperationType.LIST, `households/${householdId}/rewards`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'households', householdId, 'activity'),
        orderBy('createdAt', 'desc'),
        limit(30)
      ),
      (snap) => {
        const activity: ActivityEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            timestamp: String(data.timestamp || new Date().toISOString()),
            memberId: String(data.memberId || ''),
            type: data.type,
            summary: String(data.summary || ''),
            pointsDelta: Number(data.pointsDelta || 0),
          };
        });
        onPatch({ activity });
      },
      handleListenerError(OperationType.LIST, `households/${householdId}/activity`)
    )
  );

  return () => {
    unsubs.forEach((unsub) => unsub());
  };
}

export async function toggleTaskInFirestore(
  householdId: string,
  task: ChoreTask,
  creditMember: Member
): Promise<void> {
  const completing = task.status === 'pending';
  const delta = completing ? task.points : -task.points;
  const countDelta = completing ? 1 : -1;
  const path = `households/${householdId}/tasks/${task.id}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'households', householdId, 'tasks', task.id), {
      status: completing ? 'done' : 'pending',
      lastCompletedAt: completing ? new Date().toISOString() : deleteField(),
      lastCompletedById: completing ? creditMember.id : deleteField(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'households', householdId, 'profiles', creditMember.id), {
      points: Math.max(0, creditMember.points + delta),
      weeklyPoints: Math.max(0, creditMember.weeklyPoints + delta),
      completedCount: Math.max(0, creditMember.completedCount + countDelta),
      updatedAt: serverTimestamp(),
    });
    if (completing) {
      const actId = `a-${Date.now()}`;
      batch.set(doc(db, 'households', householdId, 'activity', actId), {
        timestamp: new Date().toISOString(),
        memberId: creditMember.id,
        type: 'chore',
        summary: clampStr(`completó «${task.title}»`, 240, 'completó una tarea'),
        pointsDelta: task.points,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveTaskInFirestore(
  householdId: string,
  taskData: Omit<ChoreTask, 'id' | 'status'>,
  editingTask?: ChoreTask | null
): Promise<void> {
  const taskId = editingTask ? editingTask.id : `t-${Date.now()}`;
  const path = `households/${householdId}/tasks/${taskId}`;
  try {
    if (editingTask) {
      await updateDoc(doc(db, 'households', householdId, 'tasks', taskId), {
        title: clampStr(taskData.title, 140, 'Tarea'),
        room: taskData.room,
        category: taskData.category,
        assigneeId: taskData.assigneeId,
        dayOfWeek: Math.min(6, Math.max(0, taskData.dayOfWeek)),
        frequency: taskData.frequency,
        points: Math.min(500, Math.max(5, taskData.points)),
        estimatedMinutes: Math.min(480, Math.max(5, taskData.estimatedMinutes)),
        autoRotate: taskData.autoRotate,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'households', householdId, 'tasks', taskId), {
        title: clampStr(taskData.title, 140, 'Tarea'),
        room: taskData.room,
        category: taskData.category,
        assigneeId: taskData.assigneeId,
        dayOfWeek: Math.min(6, Math.max(0, taskData.dayOfWeek)),
        frequency: taskData.frequency,
        points: Math.min(500, Math.max(5, taskData.points)),
        estimatedMinutes: Math.min(480, Math.max(5, taskData.estimatedMinutes)),
        status: 'pending',
        autoRotate: taskData.autoRotate,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function reassignTaskInFirestore(
  householdId: string,
  taskId: string,
  newMemberId: string
): Promise<void> {
  const path = `households/${householdId}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'households', householdId, 'tasks', taskId), {
      assigneeId: newMemberId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTaskInFirestore(householdId: string, taskId: string): Promise<void> {
  const path = `households/${householdId}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'households', householdId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function applyBulkTaskUpdatesInFirestore(
  householdId: string,
  updates: Array<{ id: string; assigneeId: string; status?: 'pending' | 'done' }>,
  actorId: string,
  activitySummary: string
): Promise<void> {
  const path = `households/${householdId}/tasks`;
  try {
    const batch = writeBatch(db);
    updates.forEach((u) => {
      const payload: Record<string, unknown> = {
        assigneeId: u.assigneeId,
        updatedAt: serverTimestamp(),
      };
      if (u.status) {
        payload.status = u.status;
        if (u.status === 'pending') {
          payload.lastCompletedAt = deleteField();
          payload.lastCompletedById = deleteField();
        }
      }
      batch.update(doc(db, 'households', householdId, 'tasks', u.id), payload);
    });
    batch.set(doc(db, 'households', householdId, 'activity', `a-${Date.now()}`), {
      timestamp: new Date().toISOString(),
      memberId: actorId,
      type: 'rotation',
      summary: clampStr(activitySummary, 240, 'actualizó turnos'),
      pointsDelta: 0,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addShoppingItemInFirestore(
  householdId: string,
  item: Omit<ShoppingItem, 'id' | 'addedById' | 'bought' | 'addedAt'>,
  addedById: string
): Promise<void> {
  const id = `s-${Date.now()}`;
  const path = `households/${householdId}/shopping/${id}`;
  try {
    await setDoc(doc(db, 'households', householdId, 'shopping', id), {
      name: clampStr(item.name, 120, 'Producto'),
      quantity: clampStr(item.quantity, 60, '1 ud'),
      aisle: item.aisle,
      urgent: item.urgent,
      addedById,
      bought: false,
      estimatedPrice: Math.max(0, item.estimatedPrice),
      addedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleShoppingBoughtInFirestore(
  householdId: string,
  item: ShoppingItem,
  buyerMember: Member
): Promise<void> {
  const buying = !item.bought;
  const pointsDelta = buying ? 10 : -10;
  const path = `households/${householdId}/shopping/${item.id}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'households', householdId, 'shopping', item.id), {
      bought: buying,
      boughtById: buying ? buyerMember.id : deleteField(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'households', householdId, 'profiles', buyerMember.id), {
      points: Math.max(0, buyerMember.points + pointsDelta),
      weeklyPoints: Math.max(0, buyerMember.weeklyPoints + pointsDelta),
      updatedAt: serverTimestamp(),
    });
    if (buying) {
      batch.set(doc(db, 'households', householdId, 'activity', `a-${Date.now()}`), {
        timestamp: new Date().toISOString(),
        memberId: buyerMember.id,
        type: 'shopping',
        summary: clampStr(`compró «${item.name}»`, 240, 'compró un producto'),
        pointsDelta: 10,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteShoppingItemInFirestore(
  householdId: string,
  itemId: string
): Promise<void> {
  const path = `households/${householdId}/shopping/${itemId}`;
  try {
    await deleteDoc(doc(db, 'households', householdId, 'shopping', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearBoughtInFirestore(
  householdId: string,
  boughtIds: string[]
): Promise<void> {
  if (boughtIds.length === 0) return;
  const path = `households/${householdId}/shopping`;
  try {
    const batch = writeBatch(db);
    boughtIds.forEach((id) => {
      batch.delete(doc(db, 'households', householdId, 'shopping', id));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function convertBoughtToBillInFirestore(
  householdId: string,
  boughtItems: ShoppingItem[],
  actorId: string
): Promise<void> {
  if (boughtItems.length === 0) return;
  const total = Math.max(
    1,
    Math.round(boughtItems.reduce((sum, s) => sum + s.estimatedPrice, 0) * 100) / 100
  );
  const today = new Date().toISOString().slice(0, 10);
  const billId = `b-${Date.now()}`;
  const path = `households/${householdId}/bills/${billId}`;

  try {
    const batch = writeBatch(db);
    const notes = clampStr(boughtItems.map((b) => b.name).join(', '), 300, '');
    const billPayload: Record<string, unknown> = {
      title: clampStr(`Compra supermercado (${boughtItems.length} artículos)`, 140, 'Compra'),
      category: 'Compra',
      amount: total,
      dueDate: today,
      status: 'paid',
      responsibleId: actorId,
      paidById: actorId,
      paidAt: today,
      recurring: 'Puntual',
      splitEqually: true,
      updatedAt: serverTimestamp(),
    };
    if (notes) billPayload.notes = notes;
    batch.set(doc(db, 'households', householdId, 'bills', billId), billPayload);
    boughtItems.forEach((item) => {
      batch.delete(doc(db, 'households', householdId, 'shopping', item.id));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveBillInFirestore(
  householdId: string,
  billData: Omit<BillReminder, 'id' | 'status'>
): Promise<void> {
  const billId = `b-${Date.now()}`;
  const path = `households/${householdId}/bills/${billId}`;
  try {
    const payload: Record<string, unknown> = {
      title: clampStr(billData.title, 140, 'Factura'),
      category: billData.category,
      amount: Math.max(0.01, billData.amount),
      dueDate: billData.dueDate,
      status: 'pending',
      responsibleId: billData.responsibleId,
      recurring: billData.recurring,
      splitEqually: billData.splitEqually,
      updatedAt: serverTimestamp(),
    };
    if (billData.notes?.trim()) {
      payload.notes = clampStr(billData.notes, 300, '');
    }
    await setDoc(doc(db, 'households', householdId, 'bills', billId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleBillPaidInFirestore(
  householdId: string,
  bill: BillReminder,
  payerMember: Member
): Promise<void> {
  const markingPaid = bill.status === 'pending';
  const path = `households/${householdId}/bills/${bill.id}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'households', householdId, 'bills', bill.id), {
      status: markingPaid ? 'paid' : 'pending',
      paidById: markingPaid ? payerMember.id : deleteField(),
      paidAt: markingPaid ? new Date().toISOString().slice(0, 10) : deleteField(),
      updatedAt: serverTimestamp(),
    });
    if (markingPaid) {
      batch.update(doc(db, 'households', householdId, 'profiles', payerMember.id), {
        points: payerMember.points + 5,
        weeklyPoints: payerMember.weeklyPoints + 5,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'households', householdId, 'activity', `a-${Date.now()}`), {
        timestamp: new Date().toISOString(),
        memberId: payerMember.id,
        type: 'bill',
        summary: clampStr(`pagó «${bill.title}»`, 240, 'pagó una factura'),
        pointsDelta: 5,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBillInFirestore(householdId: string, billId: string): Promise<void> {
  const path = `households/${householdId}/bills/${billId}`;
  try {
    await deleteDoc(doc(db, 'households', householdId, 'bills', billId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function redeemRewardInFirestore(
  householdId: string,
  reward: RewardItem,
  activeMember: Member
): Promise<void> {
  const path = `households/${householdId}/profiles/${activeMember.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'households', householdId, 'profiles', activeMember.id), {
      points: Math.max(0, activeMember.points - reward.costPoints),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'households', householdId, 'activity', `a-${Date.now()}`), {
      timestamp: new Date().toISOString(),
      memberId: activeMember.id,
      type: 'reward',
      summary: clampStr(`canjeó «${reward.title}»`, 240, 'canjeó una recompensa'),
      pointsDelta: -reward.costPoints,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addRewardInFirestore(
  householdId: string,
  reward: Omit<RewardItem, 'id'>
): Promise<void> {
  const rewardId = `r-${Date.now()}`;
  const path = `households/${householdId}/rewards/${rewardId}`;
  try {
    await setDoc(doc(db, 'households', householdId, 'rewards', rewardId), {
      title: clampStr(reward.title, 120, 'Recompensa'),
      description: clampStr(reward.description, 240, 'Recompensa del hogar'),
      costPoints: Math.min(5000, Math.max(10, reward.costPoints)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addMemberInFirestore(
  householdId: string,
  name: string,
  roleLabel: string
): Promise<string> {
  const memberId = `m-${Date.now()}`;
  const path = `households/${householdId}/profiles/${memberId}`;
  try {
    await setDoc(doc(db, 'households', householdId, 'profiles', memberId), {
      name: clampStr(name, 60, 'Conviviente'),
      roleLabel: clampStr(roleLabel, 40, 'Conviviente'),
      points: 0,
      weeklyPoints: 0,
      completedCount: 0,
      streakDays: 0,
      updatedAt: serverTimestamp(),
    });
    return memberId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeMemberInFirestore(
  householdId: string,
  memberId: string,
  fallbackMemberId: string,
  tasksToReassign: ChoreTask[],
  billsToReassign: BillReminder[]
): Promise<void> {
  const path = `households/${householdId}/profiles/${memberId}`;
  try {
    const batch = writeBatch(db);
    tasksToReassign.forEach((t) => {
      batch.update(doc(db, 'households', householdId, 'tasks', t.id), {
        assigneeId: fallbackMemberId,
        updatedAt: serverTimestamp(),
      });
    });
    billsToReassign.forEach((b) => {
      batch.update(doc(db, 'households', householdId, 'bills', b.id), {
        responsibleId: fallbackMemberId,
        updatedAt: serverTimestamp(),
      });
    });
    batch.delete(doc(db, 'households', householdId, 'profiles', memberId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateSettingsInFirestore(
  householdId: string,
  settings: HouseholdSettings
): Promise<void> {
  const path = `households/${householdId}`;
  try {
    await updateDoc(doc(db, 'households', householdId), {
      houseName: clampStr(settings.houseName, 80, 'Mi hogar'),
      houseMode: settings.houseMode,
      weeklyGoalPoints: Math.min(1000, Math.max(30, settings.weeklyGoalPoints)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resetDemoInFirestore(householdId: string): Promise<void> {
  const path = `households/${householdId}`;
  try {
    const subcols = ['profiles', 'tasks', 'shopping', 'bills', 'rewards', 'activity'] as const;
    const batch = writeBatch(db);

    for (const subcol of subcols) {
      const snap = await getDocs(query(collection(db, 'households', householdId, subcol), limit(150)));
      snap.docs.forEach((d) => batch.delete(d.ref));
    }

    const initial = createInitialHouseholdState();
    batch.update(doc(db, 'households', householdId), {
      houseName: initial.settings.houseName,
      houseMode: initial.settings.houseMode,
      weeklyGoalPoints: initial.settings.weeklyGoalPoints,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await seedHouseholdCollections(householdId, initial);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
