interface HomeScreenProps {
  onNew: () => void
  onContinue: () => void
  onSettings: () => void
}

export function HomeScreen({ onNew, onContinue, onSettings }: HomeScreenProps) {
  return (
    <main className="home">
      <h1>기지</h1>
      <p>새 판을 시작하거나, 저장칸을 골라 이어갑니다.</p>
      <button type="button" className="home-button is-primary" onClick={onNew}>
        새 게임
      </button>
      <button type="button" className="home-button" onClick={onContinue}>
        이어서 하기
      </button>
      <button type="button" className="home-button" onClick={onSettings}>
        설정
      </button>
    </main>
  )
}
