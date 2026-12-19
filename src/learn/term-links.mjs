import {glossary} from '../incidents/glossary.mjs'

// Keep shared links independent of the order of the vocabulary list.
export const termSlug=term=>'term-'+term.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
export const termBySlug=new Map(glossary.map(x=>[termSlug(x.term),x]))
