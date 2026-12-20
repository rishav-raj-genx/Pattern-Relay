const context = document.querySelector('canvas')?.getContext('2d')
if (context) {
  context.lineWidth = 6
  for (const y of [10, 30]) {
    context.beginPath()
    context.moveTo(0, y)
    context.lineTo(108, y)
    context.stroke()
    context.setLineDash([16, 8])
  }
}
