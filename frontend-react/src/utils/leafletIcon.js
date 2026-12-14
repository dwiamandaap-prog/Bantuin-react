import L from 'leaflet'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

export const defaultMarkerIcon = L.icon({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

function pin(letter, color) {
  return L.divIcon({
    className: 'task-pin',
    html: `<span class="task-pin-body" style="background:${color}"><b>${letter}</b></span>`,
    iconSize: [34, 42],
    iconAnchor: [17, 41],
    popupAnchor: [0, -38],
  })
}

// Titik A = pengambilan, titik B = tujuan/pengantaran
export const pickupIcon = pin('A', '#245b43')
export const dropoffIcon = pin('B', '#e69a42')

export const runnerIcon = L.divIcon({
  className: 'runner-marker',
  html: '<span class="runner-marker-pulse"></span><span class="runner-marker-dot"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
})