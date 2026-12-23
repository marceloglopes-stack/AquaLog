import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Database } from 'sql.js';
import {
  AquaLogState,
  Aquarium,
  BackupFormat,
  BackupInspection,
  DatabaseStats,
  InhabitantRecord,
  MeasurementRecord,
  ParameterConfig,
  ParameterTemplateRecord,
  RoutineCategoryRecord,
  RoutineRecord,
  RoutineTemplateRecord,
  TankStyleRecord,
  UnitRecord,
} from '../types/aqualog';
import { INITIAL_STATE } from '../data/seedData';
import { TODAY_KEY } from '../utils/format';
import {
  createDatabaseFromSqliteBytes,
  dbAddAquarium,
  dbAddInhabitant,
  dbAddMeasurement,
  dbAddRoutine,
  dbDeleteAquarium,
  dbDeleteInhabitant,
  dbDeleteMeasurement,
  dbDeleteParameterTemplate,
  dbDeleteRoutine,
  dbDeleteRoutineCategory,
  dbDeleteRoutineTemplate,
  dbDeleteTankStyle,
  dbDeleteUnit,
  dbUpdateAquarium,
  dbUpdateAquariumParameters,
  dbUpdateInhabitant,
  dbUpdateMeasurement,
  dbUpdateRoutine,
  dbUpsertParameterTemplate,
  dbUpsertRoutineCategory,
  dbUpsertRoutineTemplate,
  dbUpsertTankStyle,
  dbUpsertUnit,
  exportDatabaseAsJson,
  exportDatabaseAsSqlite,
  getDatabaseStats,
  initDatabase,
  inspectBackupFile,
  readAllState,
  resetDatabaseToSeed,
  saveDatabaseToLocalStorage,
  writeAllState,
} from '../db/sqliteDb';

interface AquaLogContextValue {
  state: AquaLogState;
  isReady: boolean;
  dbError: string | null;
  storageWarning: string | null;
  dbStats: DatabaseStats | null;
  addAquarium: (aquarium: Aquarium) => void;
  updateAquarium: (aquarium: Aquarium) => void;
  deleteAquarium: (tankId: string) => void;
  addRoutine: (routine: Omit<RoutineRecord, 'id'>) => RoutineRecord;
  updateRoutine: (routine: RoutineRecord) => void;
  deleteRoutine: (routineId: string) => void;
  toggleRoutineDoneOnDate: (routineId: string, dateKey?: string) => void;
  addMeasurement: (measurement: Omit<MeasurementRecord, 'id'>) => MeasurementRecord;
  updateMeasurement: (measurement: MeasurementRecord) => void;
  deleteMeasurement: (measurementId: string) => void;
  addCustomParameter: (tankId: string, param: ParameterConfig) => void;
  addInhabitant: (item: Omit<InhabitantRecord, 'id'>) => InhabitantRecord;
  updateInhabitant: (item: InhabitantRecord) => void;
  deleteInhabitant: (inhabitantId: string) => void;
  // Registries CRUD
  saveTankStyle: (item: Omit<TankStyleRecord, 'id'> & { id?: string }) => void;
  deleteTankStyle: (id: string) => void;
  saveParameterTemplate: (item: Omit<ParameterTemplateRecord, 'id'> & { id?: string }) => void;
  deleteParameterTemplate: (id: string) => void;
  saveUnit: (item: Omit<UnitRecord, 'id'> & { id?: string }) => void;
  deleteUnit: (id: string) => void;
  saveRoutineCategory: (item: Omit<RoutineCategoryRecord, 'id'> & { id?: string }) => void;
  deleteRoutineCategory: (id: string) => void;
  saveRoutineTemplate: (item: Omit<RoutineTemplateRecord, 'id'> & { id?: string }) => void;
  deleteRoutineTemplate: (id: string) => void;
  // Backup / Restore
  exportBackup: (format: BackupFormat) => { fileName: string; sizeBytes: number };
  inspectBackup: (file: File) => Promise<BackupInspection>;
  restoreBackup: (inspection: BackupInspection) => Promise<void>;
  resetDemoData: () => void;
  clearStorageWarning: () => void;
}

const AquaLogContext = createContext<AquaLogContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function formatBackupTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(
    now.getHours()
  )}${pad(now.getMinutes())}`;
}

export function AquaLogProvider({ children }: { children: React.ReactNode }) {
  const dbRef = useRef<Database | null>(null);
  const [state, setState] = useState<AquaLogState>(INITIAL_STATE);
  const [dbStats, setDbStats] = useState<DatabaseStats | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    initDatabase()
      .then(({ db, state: loadedState, stats }) => {
        if (!active) {
          db.close();
          return;
        }
        dbRef.current = db;
        setState(loadedState);
        setDbStats(stats);
        setDbError(null);
        setIsReady(true);
      })
      .catch((err) => {
        if (!active) return;
        setDbError(
          err instanceof Error
            ? err.message
            : 'Não foi possível inicializar o banco SQLite local.'
        );
        setIsReady(true);
      });

    return () => {
      active = false;
      if (dbRef.current) {
        dbRef.current.close();
        dbRef.current = null;
      }
    };
  }, []);

  const commitDbChanges = useCallback((mutate: (db: Database) => void) => {
    const db = dbRef.current;
    if (!db) return;
    mutate(db);
    const nextState = readAllState(db);
    setState(nextState);
    try {
      saveDatabaseToLocalStorage(db);
      setStorageWarning(null);
    } catch (err) {
      setStorageWarning(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar os dados no localStorage.'
      );
    }
    setDbStats(getDatabaseStats(db, nextState));
  }, []);

  const addAquarium = useCallback(
    (aquarium: Aquarium) => commitDbChanges((db) => dbAddAquarium(db, aquarium)),
    [commitDbChanges]
  );

  const updateAquarium = useCallback(
    (aquarium: Aquarium) => commitDbChanges((db) => dbUpdateAquarium(db, aquarium)),
    [commitDbChanges]
  );

  const deleteAquarium = useCallback(
    (tankId: string) => commitDbChanges((db) => dbDeleteAquarium(db, tankId)),
    [commitDbChanges]
  );

  const addRoutine = useCallback(
    (routineData: Omit<RoutineRecord, 'id'>): RoutineRecord => {
      const created: RoutineRecord = { ...routineData, id: makeId('r') };
      commitDbChanges((db) => dbAddRoutine(db, created));
      return created;
    },
    [commitDbChanges]
  );

  const updateRoutine = useCallback(
    (routine: RoutineRecord) => commitDbChanges((db) => dbUpdateRoutine(db, routine)),
    [commitDbChanges]
  );

  const deleteRoutine = useCallback(
    (routineId: string) => commitDbChanges((db) => dbDeleteRoutine(db, routineId)),
    [commitDbChanges]
  );

  const toggleRoutineDoneOnDate = useCallback(
    (routineId: string, dateKey: string = TODAY_KEY) => {
      commitDbChanges((db) => {
        const current = readAllState(db).routines.find((r) => r.id === routineId);
        if (!current) return;
        const completed = new Set(current.completedDates || []);
        const currentlyDone =
          completed.has(dateKey) ||
          (current.status === 'done' &&
            (!current.completedDates || current.completedDates.length === 0) &&
            dateKey <= TODAY_KEY);

        const updated: RoutineRecord = currentlyDone
          ? {
              ...current,
              status:
                dateKey === TODAY_KEY
                  ? 'pending'
                  : current.status === 'done'
                  ? 'pending'
                  : current.status,
              completedDates: Array.from(completed).filter((d) => d !== dateKey),
            }
          : {
              ...current,
              status: dateKey === TODAY_KEY ? 'done' : current.status,
              completedDates: [...Array.from(completed), dateKey],
            };

        dbUpdateRoutine(db, updated);
      });
    },
    [commitDbChanges]
  );

  const addMeasurement = useCallback(
    (data: Omit<MeasurementRecord, 'id'>): MeasurementRecord => {
      const created: MeasurementRecord = { ...data, id: makeId('m') };
      commitDbChanges((db) => dbAddMeasurement(db, created));
      return created;
    },
    [commitDbChanges]
  );

  const updateMeasurement = useCallback(
    (measurement: MeasurementRecord) =>
      commitDbChanges((db) => dbUpdateMeasurement(db, measurement)),
    [commitDbChanges]
  );

  const deleteMeasurement = useCallback(
    (measurementId: string) => commitDbChanges((db) => dbDeleteMeasurement(db, measurementId)),
    [commitDbChanges]
  );

  const addCustomParameter = useCallback(
    (tankId: string, param: ParameterConfig) => {
      commitDbChanges((db) => {
        const tank = readAllState(db).aquariums.find((t) => t.id === tankId);
        if (!tank) return;
        const exists = tank.parameters.some(
          (p) => p.name.toLowerCase() === param.name.toLowerCase()
        );
        if (exists) return;
        dbUpdateAquariumParameters(db, tankId, [...tank.parameters, param]);
      });
    },
    [commitDbChanges]
  );

  const addInhabitant = useCallback(
    (data: Omit<InhabitantRecord, 'id'>): InhabitantRecord => {
      const created: InhabitantRecord = { ...data, id: makeId('inh') };
      commitDbChanges((db) => dbAddInhabitant(db, created));
      return created;
    },
    [commitDbChanges]
  );

  const updateInhabitant = useCallback(
    (item: InhabitantRecord) => commitDbChanges((db) => dbUpdateInhabitant(db, item)),
    [commitDbChanges]
  );

  const deleteInhabitant = useCallback(
    (inhabitantId: string) => commitDbChanges((db) => dbDeleteInhabitant(db, inhabitantId)),
    [commitDbChanges]
  );

  // Registries CRUD
  const saveTankStyle = useCallback(
    (item: Omit<TankStyleRecord, 'id'> & { id?: string }) => {
      const isNew = !item.id;
      const record: TankStyleRecord = { ...item, id: item.id || makeId('ts') };
      commitDbChanges((db) => dbUpsertTankStyle(db, record, isNew));
    },
    [commitDbChanges]
  );

  const deleteTankStyle = useCallback(
    (id: string) => commitDbChanges((db) => dbDeleteTankStyle(db, id)),
    [commitDbChanges]
  );

  const saveParameterTemplate = useCallback(
    (item: Omit<ParameterTemplateRecord, 'id'> & { id?: string }) => {
      const isNew = !item.id;
      const record: ParameterTemplateRecord = { ...item, id: item.id || makeId('pt') };
      commitDbChanges((db) => dbUpsertParameterTemplate(db, record, isNew));
    },
    [commitDbChanges]
  );

  const deleteParameterTemplate = useCallback(
    (id: string) => commitDbChanges((db) => dbDeleteParameterTemplate(db, id)),
    [commitDbChanges]
  );

  const saveUnit = useCallback(
    (item: Omit<UnitRecord, 'id'> & { id?: string }) => {
      const isNew = !item.id;
      const record: UnitRecord = { ...item, id: item.id || makeId('u') };
      commitDbChanges((db) => dbUpsertUnit(db, record, isNew));
    },
    [commitDbChanges]
  );

  const deleteUnit = useCallback(
    (id: string) => commitDbChanges((db) => dbDeleteUnit(db, id)),
    [commitDbChanges]
  );

  const saveRoutineCategory = useCallback(
    (item: Omit<RoutineCategoryRecord, 'id'> & { id?: string }) => {
      const isNew = !item.id;
      const record: RoutineCategoryRecord = { ...item, id: item.id || makeId('rc') };
      commitDbChanges((db) => dbUpsertRoutineCategory(db, record, isNew));
    },
    [commitDbChanges]
  );

  const deleteRoutineCategory = useCallback(
    (id: string) => commitDbChanges((db) => dbDeleteRoutineCategory(db, id)),
    [commitDbChanges]
  );

  const saveRoutineTemplate = useCallback(
    (item: Omit<RoutineTemplateRecord, 'id'> & { id?: string }) => {
      const isNew = !item.id;
      const record: RoutineTemplateRecord = { ...item, id: item.id || makeId('rt') };
      commitDbChanges((db) => dbUpsertRoutineTemplate(db, record, isNew));
    },
    [commitDbChanges]
  );

  const deleteRoutineTemplate = useCallback(
    (id: string) => commitDbChanges((db) => dbDeleteRoutineTemplate(db, id)),
    [commitDbChanges]
  );

  const exportBackup = useCallback(
    (format: BackupFormat): { fileName: string; sizeBytes: number } => {
      const db = dbRef.current;
      if (!db) {
        throw new Error('O banco SQLite ainda não está pronto para exportação.');
      }

      const stamp = formatBackupTimestamp();
      let blob: Blob;
      let fileName: string;

      if (format === 'sqlite') {
        const bytes = exportDatabaseAsSqlite(db);
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        blob = new Blob([copy], { type: 'application/x-sqlite3' });
        fileName = `aqualog-backup-${stamp}.sqlite`;
      } else {
        const json = exportDatabaseAsJson(db);
        blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        fileName = `aqualog-backup-${stamp}.json`;
      }

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      return { fileName, sizeBytes: blob.size };
    },
    []
  );

  const inspectBackup = useCallback((file: File) => inspectBackupFile(file), []);

  const restoreBackup = useCallback(async (inspection: BackupInspection) => {
    if (inspection.format === 'sqlite' && inspection.rawSqliteBytes) {
      const nextDb = await createDatabaseFromSqliteBytes(inspection.rawSqliteBytes);
      const prevDb = dbRef.current;
      dbRef.current = nextDb;
      prevDb?.close();

      const nextState = readAllState(nextDb);
      setState(nextState);
      saveDatabaseToLocalStorage(nextDb);
      setStorageWarning(null);
      setDbStats(getDatabaseStats(nextDb, nextState));
      return;
    }

    const db = dbRef.current;
    if (!db) {
      throw new Error('O banco SQLite ainda não está pronto para restauração.');
    }
    writeAllState(db, inspection.state);
    const nextState = readAllState(db);
    setState(nextState);
    saveDatabaseToLocalStorage(db);
    setStorageWarning(null);
    setDbStats(getDatabaseStats(db, nextState));
  }, []);

  const resetDemoData = useCallback(() => {
    commitDbChanges((db) => resetDatabaseToSeed(db));
  }, [commitDbChanges]);

  const clearStorageWarning = useCallback(() => setStorageWarning(null), []);

  return (
    <AquaLogContext.Provider
      value={{
        state,
        isReady,
        dbError,
        storageWarning,
        dbStats,
        addAquarium,
        updateAquarium,
        deleteAquarium,
        addRoutine,
        updateRoutine,
        deleteRoutine,
        toggleRoutineDoneOnDate,
        addMeasurement,
        updateMeasurement,
        deleteMeasurement,
        addCustomParameter,
        addInhabitant,
        updateInhabitant,
        deleteInhabitant,
        saveTankStyle,
        deleteTankStyle,
        saveParameterTemplate,
        deleteParameterTemplate,
        saveUnit,
        deleteUnit,
        saveRoutineCategory,
        deleteRoutineCategory,
        saveRoutineTemplate,
        deleteRoutineTemplate,
        exportBackup,
        inspectBackup,
        restoreBackup,
        resetDemoData,
        clearStorageWarning,
      }}
    >
      {children}
    </AquaLogContext.Provider>
  );
}

export function useAquaLog(): AquaLogContextValue {
  const ctx = useContext(AquaLogContext);
  if (!ctx) {
    throw new Error('useAquaLog must be used inside AquaLogProvider');
  }
  return ctx;
}
