"""relief.py의 puff만 따로 (relief.py는 불러오면 바로 그림을 읽는다)"""
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as spl
def puff(mask):  # 테두리에서 0이고 안으로 갈수록 둥글게 부푸는 높이. 폭이 w인 띠는 지름 w인 원통이 된다
    ys, xs = np.nonzero(mask); idx = -np.ones(mask.shape, np.int64); idx[ys, xs] = np.arange(len(ys)); I, J = [], []
    for dy, dx in ((0, 1), (1, 0)):
        a = idx[:mask.shape[0] - dy, :mask.shape[1] - dx]; b = idx[dy:, dx:]; k = (a >= 0) & (b >= 0); I += [a[k], b[k]]; J += [b[k], a[k]]
    n = len(ys); A = sp.csr_matrix((-np.ones(sum(map(len, I))), (np.concatenate(I), np.concatenate(J))), (n, n)) + sp.identity(n) * 4
    u = spl.cg(A, np.full(n, 2.0), rtol=1e-4, maxiter=3000, M=sp.diags(np.full(n, .25)))[0]; h = np.zeros(mask.shape, np.float32); h[ys, xs] = np.sqrt(np.maximum(u, 0)); return h
