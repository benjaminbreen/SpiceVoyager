import { makeCounter } from '../server/counter.js'
export default makeCounter({ env: process.env })
