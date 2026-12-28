import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import './custom.css'

import Layout from './Layout.vue'
import HomeDemo from './components/HomeDemo.vue'
import HomeHero from './components/HomeHero.vue'
import HomeRepos from './components/HomeRepos.vue'
import HomeCapabilities from './components/HomeCapabilities.vue'
import HomeProducts from './components/HomeProducts.vue'
import HomePreview from './components/HomePreview.vue'
import HomeShots from './components/HomeShots.vue'
import ShotGallery from './components/ShotGallery.vue'
import HomeDataModel from './components/HomeDataModel.vue'
import HomeArchitecture from './components/HomeArchitecture.vue'
import HomeQuickstart from './components/HomeQuickstart.vue'
import HomeBuild from './components/HomeBuild.vue'
import HomePricingTeaser from './components/HomePricingTeaser.vue'
import HomeCta from './components/HomeCta.vue'
import SectionHead from './components/SectionHead.vue'
import SealStamp from './components/SealStamp.vue'
import CheckMatrix from './components/CheckMatrix.vue'
import ArchDiagram from './components/ArchDiagram.vue'
import ArchFigures from './components/ArchFigures.vue'
import DataModelDiagram from './components/DataModelDiagram.vue'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('HomeDemo', HomeDemo)
    app.component('HomeHero', HomeHero)
    app.component('HomeRepos', HomeRepos)
    app.component('HomeCapabilities', HomeCapabilities)
    app.component('HomeProducts', HomeProducts)
    app.component('HomePreview', HomePreview)
    app.component('HomeShots', HomeShots)
    app.component('ShotGallery', ShotGallery)
    app.component('HomeDataModel', HomeDataModel)
    app.component('HomeArchitecture', HomeArchitecture)
    app.component('HomeQuickstart', HomeQuickstart)
    app.component('HomeBuild', HomeBuild)
    app.component('HomePricingTeaser', HomePricingTeaser)
    app.component('HomeCta', HomeCta)
    app.component('SectionHead', SectionHead)
    app.component('SealStamp', SealStamp)
    app.component('CheckMatrix', CheckMatrix)
    app.component('ArchDiagram', ArchDiagram)
    app.component('ArchFigures', ArchFigures)
    app.component('DataModelDiagram', DataModelDiagram)
  }
} satisfies Theme
