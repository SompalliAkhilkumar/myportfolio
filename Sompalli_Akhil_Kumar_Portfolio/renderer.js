'use strict';
importScripts('sculpture.js');
let draw, size;
onmessage=({data})=>{
  if(size!==data.size){size=data.size;draw=createSculpture(size)}
  const result=draw(...data.pose);
  const buffer=result.buffer.slice(0);
  postMessage({size,buffer},[buffer]);
};
