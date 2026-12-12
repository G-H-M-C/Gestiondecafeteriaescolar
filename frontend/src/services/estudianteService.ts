import type { Estudiante, EstudianteInput } from '../types'
import { crearServicio } from './api'

export const estudianteService = crearServicio<Estudiante, EstudianteInput>('Estudiantes')
