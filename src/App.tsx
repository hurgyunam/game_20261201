import { useEffect, useRef, useState } from 'react'
import { AdminPage } from './components/AdminPage'
import { AssemblerPopup } from './components/AssemblerPopup'
import { BottomNavigator } from './components/BottomNavigator'
import { GameScreen, type BeltCargo } from './components/GameScreen'
import { Hud } from './components/Hud'
import { StoragePopup } from './components/StoragePopup'
import { emptyAssembler, selectAssemblerRecipe } from './game/assembler'
import {
  ASSEMBLER_PLAN,
  BATTERY_PLAN,
  CHEST_PLAN,
  INPUT_PLAN,
  LAB_PLAN,
  MINER_PLAN,
  OUTPUT_PLAN,
  POWERED_MINER_PLAN,
  PUMP_PLAN,
  STEAM_PLAN,
  WATER_WHEEL_PLAN,
  centerPlacement,
  clampPlacement,
  commitConveyorLine,
  commitPipeLine,
  commitPlacement,
  commitPort,
  commitPowerLine,
  isLineTool,
  isPortPlan,
  type BuildTool,
  type BuildingPlan,
  type DirectedPlacement,
  type Placement,
} from './game/build'
import { craft, type Recipe } from './game/craft'
import { demolishAt } from './game/demolish'
import { emptyLab } from './game/lab'
import { TICK_MS, stepLogistics, type Shipment } from './game/logistics'
import { emptyBattery, emptySteam } from './game/power'
import type { MenuTab } from './game/menus'
import {
  BATTERY_RESEARCH,
  finishResearch,
  isAdminRequest,
  isLocalHost,
  loadResearch,
  withBuiltInResearch,
  type ResearchDef,
} from './game/research'
import { keepSession, startGame } from './game/start'
import { releaseEmptyStashes } from './game/storage'
import { initialCamera, turnDirection, type Direction } from './game/world'

const STRUCTURE_PLANS = {
  miner: MINER_PLAN,
  'powered-miner': POWERED_MINER_PLAN,
  chest: CHEST_PLAN,
  assembler: ASSEMBLER_PLAN,
  lab: LAB_PLAN,
  'water-wheel': WATER_WHEEL_PLAN,
  pump: PUMP_PLAN,
  'steam-generator': STEAM_PLAN,
  battery: BATTERY_PLAN,
  input: INPUT_PLAN,
  output: OUTPUT_PLAN,
} satisfies Record<Exclude<BuildTool, 'conveyor' | 'pipe' | 'power-line'>, BuildingPlan>

const ASSEMBLER_BLOCKED = '들어온 재료를 둘 반경 5칸 안의 상자가 없습니다.'

export default function App() {
  const [game, setGame] = useState(startGame)
  const [camera, setCamera] = useState(() => initialCamera(game.world))
  const [menu, setMenu] = useState<MenuTab>('build')
  const [openStorageId, setOpenStorageId] = useState<string | null>(null)
  const [selectedStorageId, setSelectedStorageId] = useState<string | null>(null)
  const [buildTool, setBuildTool] = useState<BuildTool | null>(null)
  const [placement, setPlacement] = useState<Placement | null>(null)
  const [facing, setFacing] = useState<Direction>('north')
  const [openAssemblerId, setOpenAssemblerId] = useState<string | null>(null)
  const [assemblerAlert, setAssemblerAlert] = useState<string | null>(null)
  const [demolishing, setDemolishing] = useState(false)
  const [demolishNote, setDemolishNote] = useState<string | null>(null)
  const [cargo, setCargo] = useState<BeltCargo[]>([])
  const [catalog, setCatalog] = useState<ResearchDef[]>(() => withBuiltInResearch(loadResearch()))
  const [adminOpen, setAdminOpen] = useState(isAdminRequest)
  const shipped = useRef<Shipment[]>([])
  const openStorage = openStorageId ? game.storages[openStorageId] : undefined
  const openAssembler = openAssemblerId ? game.assemblers[openAssemblerId] : undefined
  const craftStorage = selectedStorageId ? (game.storages[selectedStorageId] ?? null) : null
  const plan = buildTool && !isLineTool(buildTool) ? STRUCTURE_PLANS[buildTool] : null

  useEffect(() => {
    const timer = window.setInterval(() => {
      setGame((current) => {
        const next = stepLogistics(current)
        shipped.current = next.shipments
        return next.state
      })
      const batch = shipped.current
      shipped.current = []
      if (batch.length === 0) return
      const now = performance.now()
      setCargo((items) => [
        ...items.filter((item) => now - item.born < item.duration),
        ...batch.map((shipment, index) => ({
          id: `${now}-${index}-${shipment.itemId}`,
          itemId: shipment.itemId,
          tiles: shipment.tiles,
          born: now,
          duration: TICK_MS,
        })),
      ])
    }, TICK_MS)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const syncAdmin = () => setAdminOpen(isAdminRequest())
    const syncCatalog = () => setCatalog(withBuiltInResearch(loadResearch()))
    window.addEventListener('hashchange', syncAdmin)
    window.addEventListener('popstate', syncAdmin)
    window.addEventListener('storage', syncCatalog)
    window.addEventListener('focus', syncCatalog)
    return () => {
      window.removeEventListener('hashchange', syncAdmin)
      window.removeEventListener('popstate', syncAdmin)
      window.removeEventListener('storage', syncCatalog)
      window.removeEventListener('focus', syncCatalog)
    }
  }, [])

  useEffect(() => {
    if (cargo.length === 0) return
    const timer = window.setInterval(() => {
      const now = performance.now()
      setCargo((items) => {
        const alive = items.filter((item) => now - item.born < item.duration)
        return alive.length === items.length ? items : alive
      })
    }, 200)
    return () => window.clearInterval(timer)
  }, [cargo.length])

  useEffect(() => {
    if (!buildTool && !demolishing) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setBuildTool(null)
      setPlacement(null)
      setDemolishing(false)
      setDemolishNote(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [buildTool, demolishing])

  function openStorageBox(storageId: string) {
    setOpenAssemblerId(null)
    setAssemblerAlert(null)
    setSelectedStorageId(storageId)
    setOpenStorageId(storageId)
  }

  function openAssemblerBox(assemblerId: string) {
    setOpenStorageId(null)
    setAssemblerAlert(null)
    setOpenAssemblerId(assemblerId)
  }

  function chooseAssemblerRecipe(recipe: Recipe) {
    const assemblerId = openAssemblerId
    if (!assemblerId) return
    let blocked = false
    setGame((current) => {
      const next = selectAssemblerRecipe(
        current.world,
        current.storages,
        current.assemblers,
        assemblerId,
        recipe.id,
      )
      blocked = next.blocked
      if (next.storages === current.storages && next.assemblers === current.assemblers) return current
      return { ...current, storages: next.storages, assemblers: next.assemblers }
    })
    setAssemblerAlert(blocked ? ASSEMBLER_BLOCKED : null)
  }

  function completeResearch(id: string) {
    setGame((current) => {
      const completed = finishResearch(catalog, current.completedResearch ?? [], current.researchPoints ?? 0, id)
      if (!completed) return current
      return {
        ...current,
        completedResearch: completed.completed,
        researchPoints: completed.researchPoints,
      }
    })
  }

  function openAdmin() {
    const url = new URL(window.location.href)
    url.hash = '/admin'
    window.history.pushState({}, '', `${url.pathname}${url.search}#/admin`)
    setAdminOpen(true)
  }

  function closeAdmin() {
    const url = new URL(window.location.href)
    url.pathname = '/'
    url.hash = ''
    window.history.pushState({}, '', `${url.pathname}${url.search}`)
    setCatalog(withBuiltInResearch(loadResearch()))
    setAdminOpen(false)
  }

  function craftRecipe(recipe: Recipe) {
    setGame((current) => {
      if (!selectedStorageId) return current
      const storage = current.storages[selectedStorageId]
      if (!storage) return current
      const next = craft(storage, recipe)
      if (!next) return current
      const released = releaseEmptyStashes(current.world, {
        ...current.storages,
        [selectedStorageId]: next,
      })
      return { ...current, world: released.world, storages: released.storages }
    })
  }

  function toggleDemolish() {
    setOpenStorageId(null)
    setOpenAssemblerId(null)
    setAssemblerAlert(null)
    setBuildTool(null)
    setPlacement(null)
    setDemolishNote(null)
    setDemolishing((current) => !current)
  }

  function demolishTile(x: number, y: number) {
    const preview = demolishAt(game, x, y)
    setDemolishNote(preview.notice)
    if (!preview.removedId) return
    const removedId = preview.removedId
    setGame((current) => {
      const next = demolishAt(current, x, y)
      return next.removedId ? next.state : current
    })
    setOpenStorageId((id) => (id === removedId ? null : id))
    setOpenAssemblerId((id) => (id === removedId ? null : id))
    setAssemblerAlert(null)
    setSelectedStorageId((id) => (id === removedId ? null : id))
  }

  function selectBuild(tool: BuildTool) {
    setOpenStorageId(null)
    setOpenAssemblerId(null)
    setAssemblerAlert(null)
    setDemolishing(false)
    setDemolishNote(null)
    if (buildTool === tool) {
      setBuildTool(null)
      setPlacement(null)
      return
    }
    setBuildTool(tool)
    setFacing('north')
    if (isLineTool(tool)) {
      setPlacement(null)
      return
    }
    const nextPlan = STRUCTURE_PLANS[tool]
    setPlacement(centerPlacement(camera, nextPlan, game.world.size))
  }

  function movePlacement(x: number, y: number) {
    if (!plan) return
    setPlacement((current) =>
      current ? clampPlacement(x, y, game.world.size, plan.w, plan.h) : current,
    )
  }

  function confirmPlacement() {
    if (!plan || !placement) return
    const currentPlan = plan
    const currentPlacement = placement
    const currentFacing = facing
    setGame((current) => {
      if (isPortPlan(currentPlan)) {
        const next = commitPort(current.world, current.storages, currentPlan, currentPlacement, currentFacing)
        if (!next) return current
        return keepSession(current, next)
      }
      if (currentPlan.kind === 'battery' && !(current.completedResearch ?? []).includes(BATTERY_RESEARCH.id)) {
        return current
      }
      const next = commitPlacement(current.world, current.storages, currentPlan, currentPlacement)
      if (!next) return current
      const built = next.world.structures[next.world.structures.length - 1]
      const session = keepSession(current, next)
      if (built?.kind === 'assembler') {
        return { ...session, assemblers: { ...session.assemblers, [built.id]: emptyAssembler(built.id) } }
      }
      if (built?.kind === 'lab') {
        return { ...session, labs: { ...session.labs, [built.id]: emptyLab(built.id) } }
      }
      if (built?.kind === 'steam-generator') {
        return { ...session, steams: { ...session.steams, [built.id]: emptySteam(built.id) } }
      }
      if (built?.kind === 'battery') {
        return { ...session, batteries: { ...session.batteries, [built.id]: emptyBattery(built.id) } }
      }
      return session
    })
    setBuildTool(null)
    setPlacement(null)
  }

  function placeLine(tiles: DirectedPlacement[]) {
    setGame((current) => {
      const next =
        buildTool === 'pipe'
          ? commitPipeLine(current.world, current.storages, tiles)
          : buildTool === 'power-line'
            ? commitPowerLine(current.world, current.storages, tiles)
            : commitConveyorLine(current.world, current.storages, tiles)
      if (!next) return current
      return keepSession(current, next)
    })
  }

  if (adminOpen) {
    if (!isLocalHost()) {
      return (
        <main className="admin-page">
          <p className="admin-note">연구 항목 편집은 localhost에서만 열 수 있습니다.</p>
          <button type="button" onClick={closeAdmin}>
            게임으로
          </button>
        </main>
      )
    }
    return <AdminPage onClose={closeAdmin} />
  }

  return (
    <div className="stage">
      <div className="phone">
        <Hud researchPoints={game.researchPoints ?? 0} />
        <GameScreen
          world={game.world}
          storages={game.storages}
          camera={camera}
          plan={plan}
          placement={placement}
          facing={plan && isPortPlan(plan) ? facing : null}
          lineTool={buildTool && isLineTool(buildTool) ? buildTool : null}
          demolishing={demolishing}
          demolishNote={demolishNote}
          onToggleDemolish={toggleDemolish}
          onDemolish={demolishTile}
          onCameraChange={setCamera}
          onOpenStorage={openStorageBox}
          onOpenAssembler={openAssemblerBox}
          onMovePlacement={movePlacement}
          onConfirmPlacement={confirmPlacement}
          onRotatePlacement={() => setFacing((current) => turnDirection(current))}
          onCancelPlacement={() => {
            setBuildTool(null)
            setPlacement(null)
          }}
          onPlaceLine={placeLine}
          cargo={cargo}
          belt={game.belt ?? {}}
          batteries={game.batteries ?? {}}
        />
        <BottomNavigator
          tab={menu}
          onTabChange={setMenu}
          world={game.world}
          camera={camera}
          buildTool={buildTool}
          onSelectBuild={selectBuild}
          craftStorage={craftStorage}
          onCraft={craftRecipe}
          researchPoints={game.researchPoints ?? 0}
          catalog={catalog}
          completedResearch={game.completedResearch ?? []}
          onCompleteResearch={completeResearch}
          onOpenAdmin={openAdmin}
          batteries={game.batteries ?? {}}
        />
        {openStorage && <StoragePopup storage={openStorage} onClose={() => setOpenStorageId(null)} />}
        {openAssembler && (
          <AssemblerPopup
            machine={openAssembler}
            alert={assemblerAlert}
            onSelect={chooseAssemblerRecipe}
            onClose={() => {
              setOpenAssemblerId(null)
              setAssemblerAlert(null)
            }}
          />
        )}
      </div>
    </div>
  )
}
