import React,{forwardRef,useImperativeHandle,useLayoutEffect,useRef,useState} from 'react'
import {EditorState,StateEffect,StateField} from '@codemirror/state'
import {lineNumbers,drawSelection,highlightActiveLine,highlightActiveLineGutter,EditorView,Decoration,keymap} from '@codemirror/view'
import {defaultKeymap,history,historyKeymap,indentLess,indentMore,insertNewlineAndIndent,undo,redo} from '@codemirror/commands'
import {defaultHighlightStyle,HighlightStyle,indentUnit,bracketMatching,indentOnInput,syntaxHighlighting} from '@codemirror/language'
import {searchKeymap,openSearchPanel} from '@codemirror/search'
import {yaml} from '@codemirror/lang-yaml'
import {tags} from '@lezer/highlight'
import {IndentDecrease,IndentIncrease,Undo2,Redo2,Search,Code,WrapText} from 'lucide-react'
import {IconButton} from '../base/ui'

const color=HighlightStyle.define([
  {tag:[tags.propertyName,tags.attributeName,tags.labelName,tags.definition(tags.name)],color:'#90dbff'},
  {tag:[tags.string,tags.special(tags.string),tags.character],color:'#deefa3'},
  {tag:[tags.bool,tags.atom,tags.number,tags.keyword,tags.null],color:'#ffd4a2'},
  {tag:tags.comment,color:'#95b8b3',fontStyle:'italic'},
  {tag:[tags.punctuation,tags.separator],color:'#afbebb'},
  {tag:[tags.invalid],color:'#ff9c8b'}
])
const linesEffect=StateEffect.define()
const marks=StateField.define({
  create:()=>Decoration.none,
  update(items,tr){
    if(tr.docChanged) items=Decoration.none
    for(const e of tr.effects) if(e.is(linesEffect)){
      const list=e.value.filter(n=>Number.isInteger(n)&&n>0&&n<=tr.state.doc.lines)
      items=Decoration.set([...new Set(list)].sort((a,b)=>a-b).map(n=>
        Decoration.line({class:'problem-line'}).range(tr.state.doc.line(n).from)))
    }
    return items
  },
  provide:f=>EditorView.decorations.from(f)
})
const night=EditorView.theme({
  '&':{color:'#f4faf7',backgroundColor:'#112f32',fontFamily:'var(--mono)',fontSize:'.895rem'},
  '.cm-scroller':{fontFamily:'inherit',lineHeight:'1.78',minHeight:'215px',overscrollBehavior:'contain',scrollbarColor:'#628982 #1b4240'},
  '.cm-content':{padding:'15px 0',caretColor:'#d8f294',fontVariantLigatures:'none'},
  '.cm-line':{padding:'0 16px 0 11px'},
  '.cm-gutters':{backgroundColor:'#112f32',borderRight:'1px solid #ffffff17',color:'#a0c1bb'},
  '.cm-lineNumbers .cm-gutterElement':{fontSize:'.93em',padding:'0 9px 0 10px',minWidth:'41px'},
  '.cm-activeLineGutter,.cm-activeLine':{backgroundColor:'#ffffff0c'},
  '&.cm-focused':{outline:'none'},
  '.cm-cursor':{borderLeftColor:'#d8f294'},
  '.cm-selectionBackground,&.cm-focused .cm-selectionBackground,::selection':{backgroundColor:'#305b69'},
  '.cm-foldPlaceholder':{color:'var(--mint)'},
  '.problem-line':{boxShadow:'inset 4px 0 #f58b68',background:'#9f311b4a'},
  '.cm-panels':{backgroundColor:'#e7f2eb',color:'#133933',fontSize:'.9rem'},
  '.cm-searchMatch':{backgroundColor:'#ffe18160',outline:'1px solid #ffd06a'},
  '.cm-searchMatch-selected':{backgroundColor:'#96ffea60'}
},{dark:true})
const lengthLimit=16000
export default forwardRef(function Editor({value,setValue,lines,onTest,file,shortcut='runs tests'},ref) {
  const parent=useRef(null)
  const view=useRef(null)
  const onChange=useRef(setValue),test=useRef(onTest)
  const [notice,warn]=useState('')
  onChange.current=setValue
  test.current=onTest
  useImperativeHandle(ref,()=>({
    resume(){
      const v=view.current
      if(!v)return
      v.focus()
      // Bring the current cursor back into view without changing the
      // selection or adding an edit to the history.
      v.dispatch({effects:EditorView.scrollIntoView(v.state.selection.main.head,{y:'center'})})
    },
    insert(text){
      const v=view.current
      if(!v||typeof text!=='string')return
      v.focus()
      if(text==='\n')return insertNewlineAndIndent(v)
      v.dispatch({...v.state.replaceSelection(text),scrollIntoView:true,userEvent:'input.type'})
    },
    goto(line=1){
      const v=view.current
      if(!v||!Number.isInteger(line)||line<1||line>v.state.doc.lines) return
      v.focus()
      const pos=v.state.doc.line(line).from
      v.dispatch({selection:{anchor:pos},effects:EditorView.scrollIntoView(pos,{y:'center'})})
    }
  }))
  useLayoutEffect(()=>{
    const v=new EditorView({
      parent:parent.current,
      state:EditorState.create({
        doc:value,extensions:[
          lineNumbers(),highlightActiveLineGutter(),history(),drawSelection(),indentOnInput(),bracketMatching(),
          yaml(),syntaxHighlighting(color),EditorState.tabSize.of(2),indentUnit.of('  '),highlightActiveLine(),
          EditorView.lineWrapping,night,marks,
          EditorView.contentAttributes.of({'aria-label':'YAML editor','aria-describedby':'editor-keys',tabindex:'0',autocapitalize:'off',autocorrect:'off',spellcheck:'false'}),
          EditorState.changeFilter.of(tr=>{
            if(tr.newDoc.length<=lengthLimit) return true
            queueMicrotask(()=>warn('This exercise supports up to 16,000 characters. Shorten the pasted text.'))
            return false
          }),
          keymap.of([{key:'Mod-Enter',run:()=>{test.current();return true}},...defaultKeymap,...historyKeymap,...searchKeymap]),
          EditorView.updateListener.of(u=>{
            if(u.docChanged){
              warn('')
              onChange.current(u.state.doc.toString())
            }
          })
        ]
      })
    })
    view.current=v
    return ()=>{view.current=null;v.destroy()}
  },[])
  useLayoutEffect(()=>{
    const v=view.current
    if(v&&v.state.doc.toString()!==value) v.dispatch({changes:{from:0,to:v.state.doc.length,insert:value}})
  },[value])
  useLayoutEffect(()=>{view.current?.dispatch({effects:linesEffect.of(lines)})},[lines])
  const tool=(label,fn,Icon)=><IconButton label={label} onClick={()=>{
    const v=view.current
    v.focus()
    fn(v)
  }}><Icon size={16}/></IconButton>
  return <div className="editor-host">
    <div className="editor-box">
      <div className="editor-bar split wrap">
        <span className="row"><Code size={16}/>{file}</span>
        <div className="row">
          {tool('Undo last edit',undo,Undo2)}
          {tool('Redo edit',redo,Redo2)}
          {tool('Decrease indentation',indentLess,IndentDecrease)}
          {tool('Increase indentation',indentMore,IndentIncrease)}
          {tool('Search in YAML',openSearchPanel,Search)}
        </div>
      </div>
      <div ref={parent}/>
    </div>
    {notice&&<p role="alert">{notice}</p>}
    <small id="editor-keys">Two spaces per level. Ctrl or ⌘ + Enter {shortcut}. Tab leaves the editor.</small>
  </div>
})
