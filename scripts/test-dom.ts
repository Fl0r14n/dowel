import { GlobalRegistrator } from '@happy-dom/global-registrator'

// preloaded, not imported by the react tests: testing-library looks for the document as it loads, before any import beside it runs
GlobalRegistrator.register()
