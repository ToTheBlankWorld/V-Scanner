import { Architecture } from './components/Architecture'
import { Docs } from './components/Docs'
import { Findings } from './components/Findings'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { Honesty } from './components/Honesty'
import { Nav } from './components/Nav'
import { Pipeline } from './components/Pipeline'
import { Release } from './components/Release'
import { Screens } from './components/Screens'
import { Surfaces } from './components/Surfaces'
import { Workbench } from './components/Workbench'

export function App() {
  return (
    <>
      <a className="skip-link" href="#findings">
        Skip to content
      </a>
      <Nav />
      <main>
        <Hero />
        <Screens />
        <Findings />
        <Surfaces />
        <Pipeline />
        <Honesty />
        <Workbench />
        <Architecture />
        <Release />
        <Docs />
      </main>
      <Footer />
    </>
  )
}
