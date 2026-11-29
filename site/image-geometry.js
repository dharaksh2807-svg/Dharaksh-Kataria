/* Shared source-image geometry for optical inspection and technical annotations. */
(function (root) {
  'use strict';
  function imagePosition(position, spareX, spareY) {
    let tokens = position.match(/calc\([^)]*\)|\S+/g) || [];
    if (tokens.length === 1) tokens.push('50%');
    if (tokens.length === 2 && /^(top|bottom)$/.test(tokens[0])) tokens.reverse();
    const resolve = (token, spare) => {
      const keywords = { left: 0, top: 0, center: .5, right: 1, bottom: 1 };
      if (token in keywords) return keywords[token] * spare;
      const expression = token.replace(/^calc\((.*)\)$/, '$1').replace(/\s+/g, '');
      if (!/^[+-]?[\d.]+(?:px|%)(?:[+-][\d.]+(?:px|%))*$/.test(expression)) return NaN;
      return [...expression.matchAll(/([+-]?[\d.]+)(px|%)/g)].reduce((sum, match) => sum + Number(match[1]) * (match[2] === '%' ? spare / 100 : 1), 0);
    };
    if (tokens.length === 2) return [resolve(tokens[0], spareX), resolve(tokens[1], spareY)];
    const offsets = [spareX / 2, spareY / 2];
    for (let i = 0; i < tokens.length; i++) {
      const edge = tokens[i];
      const axis = /^(left|right)$/.test(edge) ? 0 : /^(top|bottom)$/.test(edge) ? 1 : -1;
      if (axis < 0) return [NaN, NaN];
      const spare = axis === 0 ? spareX : spareY;
      let offset = 0;
      if (tokens[i + 1] && !/^(left|right|top|bottom|center)$/.test(tokens[i + 1])) offset = resolve(tokens[++i], spare);
      offsets[axis] = /^(right|bottom)$/.test(edge) ? spare - offset : offset;
    }
    return offsets;
  }

  function objectRect(width, height, naturalWidth, naturalHeight, fit, position) {
    if (Math.min(width,height,naturalWidth,naturalHeight)<=0) return null;
    const ratios=[width/naturalWidth,height/naturalHeight];
    let scale=1;
    if (fit==='cover') scale=Math.max(...ratios);
    else if (fit==='contain' || fit==='scale-down') scale=Math.min(...ratios,fit==='scale-down'?1:Infinity);
    const renderedWidth=fit==='fill'?width:naturalWidth*scale;
    const renderedHeight=fit==='fill'?height:naturalHeight*scale;
    const [offsetX,offsetY]=imagePosition(position,width-renderedWidth,height-renderedHeight);
    if (![offsetX,offsetY,renderedWidth,renderedHeight].every(Number.isFinite)) return null;
    return {offsetX,offsetY,width:renderedWidth,height:renderedHeight};
  }
  function axisAligned(element) {
    for (let node=element;node instanceof Element;node=node.parentElement) {
      const style=getComputedStyle(node);
      if (style.perspective!=='none' || (style.rotate!=='none' && Number.parseFloat(style.rotate)!==0)) return false;
      if (style.scale!=='none' && style.scale.split(/\s+/).some(value=>Number.parseFloat(value)<=0)) return false;
      if (style.transform!=='none') {
        const matrix=new DOMMatrixReadOnly(style.transform);
        if (!matrix.is2D || Math.abs(matrix.b)>1e-8 || Math.abs(matrix.c)>1e-8 || matrix.a<=0 || matrix.d<=0) return false;
      }
    }
    return true;
  }
  function box(element) {
    const rect=element.getBoundingClientRect(),style=getComputedStyle(element);
    const number=value=>Number.parseFloat(value)||0;
    const left=number(style.borderLeftWidth)+number(style.paddingLeft);
    const right=number(style.borderRightWidth)+number(style.paddingRight);
    const top=number(style.borderTopWidth)+number(style.paddingTop);
    const bottom=number(style.borderBottomWidth)+number(style.paddingBottom);
    const width=number(style.width)+(style.boxSizing==='border-box'?0:left+right);
    const height=number(style.height)+(style.boxSizing==='border-box'?0:top+bottom);
    if (Math.min(width,height,rect.width,rect.height)<=0) return null;
    const scaleX=rect.width/width,scaleY=rect.height/height;
    return {rect,style,scaleX,scaleY,left:rect.left+left*scaleX,top:rect.top+top*scaleY,width:width-left-right,height:height-top-bottom};
  }
  function mapPoint(image, layer, x, y) {
    if (!image.complete || !image.naturalWidth || !axisAligned(image)) return null;
    const source=box(image),overlay=box(layer);
    if (!source || !overlay) return null;
    const object=objectRect(source.width,source.height,image.naturalWidth,image.naturalHeight,source.style.objectFit,source.style.objectPosition);
    if (!object) return null;
    const clientX=source.left+(object.offsetX+x*object.width)*source.scaleX;
    const clientY=source.top+(object.offsetY+y*object.height)*source.scaleY;
    const visible=clientX>=Math.max(source.left,overlay.rect.left) && clientX<=Math.min(source.left+source.width*source.scaleX,overlay.rect.right) && clientY>=Math.max(source.top,overlay.rect.top) && clientY<=Math.min(source.top+source.height*source.scaleY,overlay.rect.bottom);
    return {left:(clientX-overlay.rect.left)/overlay.scaleX,top:(clientY-overlay.rect.top)/overlay.scaleY,visible};
  }
  const api={objectPosition:imagePosition,objectRect,mapPoint};
  if (typeof module==='object' && module.exports) module.exports=api;
  else root.portfolioImageGeometry=api;
})(typeof window==='object'?window:globalThis);
