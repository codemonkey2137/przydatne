/* Copyright 2021 Matthias Müller - Ten Minute Physics, https://www.youtube.com/channel/UCTG_vrRdKYfrpqCv_WV4eyA

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

 The MIT License (MIT)
Copyright (c) 2021 NVIDIA
Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:
The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Physics functions extracted from 10-softBodies.html and challenges/softBody.html. Rendering-only code removed; shared scene, timestep, pinning and damping are supplied by lab. */
function vecSetZero(a,anr) {
				anr *= 3;
				a[anr++] = 0.0;
				a[anr++] = 0.0;
				a[anr]   = 0.0;
			}

			function vecScale(a,anr, scale) {
				anr *= 3;
				a[anr++] *= scale;
				a[anr++] *= scale;
				a[anr]   *= scale;
			}

			function vecCopy(a,anr, b,bnr) {
				anr *= 3; bnr *= 3;
				a[anr++] = b[bnr++]; 
				a[anr++] = b[bnr++]; 
				a[anr]   = b[bnr];
			}
			
			function vecAdd(a,anr, b,bnr, scale = 1.0) {
				anr *= 3; bnr *= 3;
				a[anr++] += b[bnr++] * scale; 
				a[anr++] += b[bnr++] * scale; 
				a[anr]   += b[bnr] * scale;
			}

			function vecSetDiff(dst,dnr, a,anr, b,bnr, scale = 1.0) {
				dnr *= 3; anr *= 3; bnr *= 3;
				dst[dnr++] = (a[anr++] - b[bnr++]) * scale;
				dst[dnr++] = (a[anr++] - b[bnr++]) * scale;
				dst[dnr]   = (a[anr] - b[bnr]) * scale;
			}

			function vecLengthSquared(a,anr) {
				anr *= 3;
				let a0 = a[anr], a1 = a[anr + 1], a2 = a[anr + 2];
				return a0 * a0 + a1 * a1 + a2 * a2;
			}

			function vecDistSquared(a,anr, b,bnr) {
				anr *= 3; bnr *= 3;
				let a0 = a[anr] - b[bnr], a1 = a[anr + 1] - b[bnr + 1], a2 = a[anr + 2] - b[bnr + 2];
				return a0 * a0 + a1 * a1 + a2 * a2;
			}	

			function vecDot(a,anr, b,bnr) {
				anr *= 3; bnr *= 3;
				return a[anr] * b[bnr] + a[anr + 1] * b[bnr + 1] + a[anr + 2] * b[bnr + 2];
			}	

			function vecSetCross(a,anr, b,bnr, c,cnr) {
				anr *= 3; bnr *= 3; cnr *= 3;
				a[anr++] = b[bnr + 1] * c[cnr + 2] - b[bnr + 2] * c[cnr + 1];
				a[anr++] = b[bnr + 2] * c[cnr + 0] - b[bnr + 0] * c[cnr + 2];
				a[anr]   = b[bnr + 0] * c[cnr + 1] - b[bnr + 1] * c[cnr + 0];
			}			
			
			
function matIJ(A,anr, row, col) {
				return A[9*anr + 3 * col + row];
			}

			function matSetVecProduct(dst,dnr, A,anr, b,bnr) {
				bnr *= 3; anr *= 3;
				let b0 = b[bnr++];
				let b1 = b[bnr++];
				let b2 = b[bnr];
				vecSetZero(dst,dnr);
				vecAdd(dst,dnr, A,anr++, b0);
				vecAdd(dst,dnr, A,anr++, b1);
				vecAdd(dst,dnr, A,anr,   b2);
			}

			function matSetMatProduct(Dst,dnr, A,anr, B,bnr) {
				dnr *= 3; bnr *= 3;
				matSetVecProduct(Dst,dnr++, A,anr, B,bnr++);
				matSetVecProduct(Dst,dnr++, A,anr, B,bnr++);
				matSetVecProduct(Dst,dnr++, A,anr, B,bnr++);
			}

			function matGetDeterminant(A,anr) {
				anr *= 9;
				let a11 = A[anr + 0], a12 = A[anr + 3], a13 = A[anr + 6];
				let a21 = A[anr + 1], a22 = A[anr + 4], a23 = A[anr + 7];
				let a31 = A[anr + 2], a32 = A[anr + 5], a33 = A[anr + 8];
				return a11*a22*a33 + a12*a23*a31 + a13*a21*a32 - a13*a22*a31 - a12*a21*a33 - a11*a23*a32;
			}

			function matSetInverse(A,anr) {
				let det = matGetDeterminant(A,anr);
				if (det == 0.0) {
					for (let i = 0; i < 9; i++)
						A[anr + i] = 0.0;
						return;
				}
				let invDet = 1.0 / det;
				anr *= 9;
				let a11 = A[anr + 0], a12 = A[anr + 3], a13 = A[anr + 6];
				let a21 = A[anr + 1], a22 = A[anr + 4], a23 = A[anr + 7];
				let a31 = A[anr + 2], a32 = A[anr + 5], a33 = A[anr + 8]
				A[anr + 0] =  (a22 * a33 - a23 * a32) * invDet; 
				A[anr + 3] = -(a12 * a33 - a13 * a32) * invDet;
				A[anr + 6] =  (a12 * a23 - a13 * a22) * invDet;
				A[anr + 1] = -(a21 * a33 - a23 * a31) * invDet;
				A[anr + 4] =  (a11 * a33 - a13 * a31) * invDet;
				A[anr + 7] = -(a11 * a23 - a13 * a21) * invDet;
				A[anr + 2] =  (a21 * a32 - a22 * a31) * invDet;
				A[anr + 5] = -(a11 * a32 - a12 * a31) * invDet;
				A[anr + 8] =  (a11 * a22 - a12 * a21) * invDet;
			}

			
class MullerSolver {
constructor(mesh,compliance=.03){
this.numParticles=mesh.verts.length/3;this.numTets=mesh.tetIds.length/4;this.pos=new Float32Array(mesh.verts);this.prevPos=this.pos.slice();this.vel=new Float32Array(this.pos.length);this.tetIds=mesh.tetIds;this.edgeIds=mesh.tetEdgeIds;this.restVol=new Float32Array(this.numTets);this.edgeLengths=new Float32Array(this.edgeIds.length/2);this.invMass=new Float32Array(this.numParticles);this.edgeCompliance=compliance;this.volCompliance=0;this.temp=new Float32Array(12);this.grads=new Float32Array(12);this.volIdOrder=[[1,3,2],[0,2,3],[0,3,1],[0,1,2]];this.initPhysics();
}
getTetVolume(nr) 
				{
					var id0 = this.tetIds[4 * nr];
					var id1 = this.tetIds[4 * nr + 1];
					var id2 = this.tetIds[4 * nr + 2];
					var id3 = this.tetIds[4 * nr + 3];
					vecSetDiff(this.temp,0, this.pos,id1, this.pos,id0);
					vecSetDiff(this.temp,1, this.pos,id2, this.pos,id0);
					vecSetDiff(this.temp,2, this.pos,id3, this.pos,id0);
					vecSetCross(this.temp,3, this.temp,0, this.temp,1);
					return vecDot(this.temp,3, this.temp,2) / 6.0;
				}
initPhysics() 
				{
					this.invMass.fill(0.0);
					this.restVol.fill(0.0);

					for (var i = 0; i < this.numTets; i++) {
						var vol =this.getTetVolume(i);
						this.restVol[i] = vol;
						var pInvMass = vol > 0.0 ? 1.0 / (vol / 4.0) : 0.0;
						this.invMass[this.tetIds[4 * i]] += pInvMass;
						this.invMass[this.tetIds[4 * i + 1]] += pInvMass;
						this.invMass[this.tetIds[4 * i + 2]] += pInvMass;
						this.invMass[this.tetIds[4 * i + 3]] += pInvMass;
					}
					for (var i = 0; i < this.edgeLengths.length; i++) {
						var id0 = this.edgeIds[2 * i];
						var id1 = this.edgeIds[2 * i + 1];
						this.edgeLengths[i] = Math.sqrt(vecDistSquared(this.pos,id0, this.pos,id1));
					}
				}
solveEdges(compliance, dt) {
					var alpha = compliance / dt /dt;

					for (var i = 0; i < this.edgeLengths.length; i++) {
						var id0 = this.edgeIds[2 * i];
						var id1 = this.edgeIds[2 * i + 1];
						var w0 = this.invMass[id0];
						var w1 = this.invMass[id1];
						var w = w0 + w1;
						if (w == 0.0)
							continue;

						vecSetDiff(this.grads,0, this.pos,id0, this.pos,id1);
						var len = Math.sqrt(vecLengthSquared(this.grads,0));
						if (len == 0.0)
							continue;
						vecScale(this.grads,0, 1.0 / len);
						var restLen = this.edgeLengths[i];
						var C = len - restLen;
						var s = -C / (w + alpha);
						vecAdd(this.pos,id0, this.grads,0, s * w0);
						vecAdd(this.pos,id1, this.grads,0, -s * w1);
					}
				}
solveVolumes(compliance, dt) {
					var alpha = compliance / dt /dt;

					for (var i = 0; i < this.numTets; i++) {
						var w = 0.0;
						
						for (var j = 0; j < 4; j++) {
							var id0 = this.tetIds[4 * i + this.volIdOrder[j][0]];
							var id1 = this.tetIds[4 * i + this.volIdOrder[j][1]];
							var id2 = this.tetIds[4 * i + this.volIdOrder[j][2]];

							vecSetDiff(this.temp,0, this.pos,id1, this.pos,id0);
							vecSetDiff(this.temp,1, this.pos,id2, this.pos,id0);
							vecSetCross(this.grads,j, this.temp,0, this.temp,1);
							vecScale(this.grads,j, 1.0/6.0);

							w += this.invMass[this.tetIds[4 * i + j]] * vecLengthSquared(this.grads,j);
						}
						if (w == 0.0)
							continue;

						var vol = this.getTetVolume(i);
						var restVol = this.restVol[i];
						var C = vol - restVol;
						var s = -C / (w + alpha);

						for (var j = 0; j < 4; j++) {
							var id = this.tetIds[4 * i + j];
							vecAdd(this.pos,id, this.grads,j, s * this.invMass[id])
						}
					}
				}
solve(dt)
				{
					this.solveEdges(this.edgeCompliance, dt);
					this.solveVolumes(this.volCompliance, dt);
				}
}
class NeoSolver {
constructor(mesh,devCompliance=.03,volCompliance=.001){this.numParticles=mesh.verts.length/3;this.numElems=mesh.tetIds.length/4;this.pos=new Float64Array(mesh.verts);this.prevPos=this.pos.slice();this.vel=new Float64Array(this.pos.length);this.invMass=new Float64Array(this.numParticles);this.invRestPose=new Float64Array(9*this.numElems);this.tetIds=mesh.tetIds;this.volError=0;this.devCompliance=devCompliance;this.volCompliance=volCompliance;this.P=new Float64Array(9);this.F=new Float64Array(9);this.dF=new Float64Array(9);this.grads=new Float64Array(12);this.initPhysics(1);}
initPhysics(density)
				{
					for (let i = 0; i < this.numParticles; i++)
						this.invMass[i] = 0.0;

					for (let i = 0; i < this.numElems; i++) {
						var id0 = this.tetIds[4 * i];
						var id1 = this.tetIds[4 * i + 1];
						var id2 = this.tetIds[4 * i + 2];
						var id3 = this.tetIds[4 * i + 3];
						vecSetDiff(this.invRestPose, 3 * i,     this.pos,id1, this.pos,id0);
						vecSetDiff(this.invRestPose, 3 * i + 1, this.pos,id2, this.pos,id0);
						vecSetDiff(this.invRestPose, 3 * i + 2, this.pos,id3, this.pos,id0);
						var V = matGetDeterminant(this.invRestPose, i) / 6.0;
						matSetInverse(this.invRestPose, i);
						var pm = V / 4.0 * density;
						this.invMass[id0] += pm;
						this.invMass[id1] += pm;
						this.invMass[id2] += pm;
						this.invMass[id3] += pm;
					}

					for (let i = 0; i < this.numParticles; i++) {
						if (this.invMass[i] != 0.0)
							this.invMass[i] = 1.0 / this.invMass[i];
					}

				}
solveElem(elemNr, dt) 
				{
					var C = 0.0;
					let g = this.grads;
					let ir = this.invRestPose;

					// tr(F) = 3

					var id0 = this.tetIds[4 * elemNr];
					var id1 = this.tetIds[4 * elemNr + 1];
					var id2 = this.tetIds[4 * elemNr + 2];
					var id3 = this.tetIds[4 * elemNr + 3];

					vecSetDiff(this.P,0, this.pos,id1, this.pos,id0);
					vecSetDiff(this.P,1, this.pos,id2, this.pos,id0);
					vecSetDiff(this.P,2, this.pos,id3, this.pos,id0);

					matSetMatProduct(this.F,0, this.P,0, this.invRestPose,elemNr);

					vecSetZero(g,1);
					vecAdd(g,1, this.F,0, 2.0 * matIJ(ir,elemNr, 0,0));
					vecAdd(g,1, this.F,1, 2.0 * matIJ(ir,elemNr, 0,1));
					vecAdd(g,1, this.F,2, 2.0 * matIJ(ir,elemNr, 0,2));

					vecSetZero(g,2);
					vecAdd(g,2, this.F,0, 2.0 * matIJ(ir,elemNr, 1,0));
					vecAdd(g,2, this.F,1, 2.0 * matIJ(ir,elemNr, 1,1));
					vecAdd(g,2, this.F,2, 2.0 * matIJ(ir,elemNr, 1,2));

					vecSetZero(g,3);
					vecAdd(g,3, this.F,0, 2.0 * matIJ(ir,elemNr, 2,0));
					vecAdd(g,3, this.F,1, 2.0 * matIJ(ir,elemNr, 2,1));
					vecAdd(g,3, this.F,2, 2.0 * matIJ(ir,elemNr, 2,2));

					C = vecLengthSquared(this.F,0) + vecLengthSquared(this.F,1) + vecLengthSquared(this.F,2) - 3.0;

					this.applyToElem(elemNr, C, this.devCompliance, dt);
					
					// det F = 1

					vecSetDiff(this.P,0, this.pos,id1, this.pos,id0);
					vecSetDiff(this.P,1, this.pos,id2, this.pos,id0);
					vecSetDiff(this.P,2, this.pos,id3, this.pos,id0);

					matSetMatProduct(this.F,0, this.P,0, this.invRestPose,elemNr);

					vecSetCross(this.dF,0, this.F,1, this.F,2);
					vecSetCross(this.dF,1, this.F,2, this.F,0);
					vecSetCross(this.dF,2, this.F,0, this.F,1);

					vecSetZero(g,1);
					vecAdd(g,1, this.dF,0, matIJ(ir,elemNr, 0,0));
					vecAdd(g,1, this.dF,1, matIJ(ir,elemNr, 0,1));
					vecAdd(g,1, this.dF,2, matIJ(ir,elemNr, 0,2));

					vecSetZero(g,2);
					vecAdd(g,2, this.dF,0, matIJ(ir,elemNr, 1,0));
					vecAdd(g,2, this.dF,1, matIJ(ir,elemNr, 1,1));
					vecAdd(g,2, this.dF,2, matIJ(ir,elemNr, 1,2));

					vecSetZero(g,3);
					vecAdd(g,3, this.dF,0, matIJ(ir,elemNr, 2,0));
					vecAdd(g,3, this.dF,1, matIJ(ir,elemNr, 2,1));
					vecAdd(g,3, this.dF,2, matIJ(ir,elemNr, 2,2));

					C = matGetDeterminant(this.F,0) - 1.0;
					this.volError += C;
					
					this.applyToElem(elemNr, C, this.volCompliance, dt);
				}
applyToElem(elemNr, C, compliance, dt) 
				{
					if (Math.abs(C) < 1e-7)
						return;
					let g = this.grads;

					vecSetZero(g,0);
					vecAdd(g,0, g,1, -1.0);
					vecAdd(g,0, g,2, -1.0);
					vecAdd(g,0, g,3, -1.0);
			
					let w = 0.0;
					for (let i = 0; i < 4; i++) {
						let id = this.tetIds[4 * elemNr + i];
						w += vecLengthSquared(g,i) * this.invMass[id];
					}

					if (w == 0.0) 
						return;
					var alpha = compliance / dt / dt;
					var dlambda = -C / (w + alpha);

					for (let i = 0; i < 4; i++) {
						let id = this.tetIds[4 * elemNr + i];
						vecAdd(this.pos,id, g,i, dlambda * this.invMass[id]);
					}
				}
solve(dt){this.volError=0;for(let i=0;i<this.numElems;i++)this.solveElem(i,dt);this.volError/=this.numElems;}
}
if(typeof module!=='undefined')module.exports={MullerSolver,NeoSolver};
