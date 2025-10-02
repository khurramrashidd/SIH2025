import torch
import torch.nn.functional as F
from torch_geometric.nn import GCNConv, global_mean_pool
from torch_geometric.data import Data

# This class MUST be identical to the one in your training notebook.
class KolamGNN(torch.nn.Module):
    def __init__(self):
        super(KolamGNN, self).__init__()
        self.conv1 = GCNConv(1, 16)
        self.conv2 = GCNConv(16, 32)
        self.fc = torch.nn.Linear(32, 3) # 3 output classes

    def forward(self, data):
        x, edge_index, batch = data.x, data.edge_index, data.batch
        
        # In the training script, a batch argument is implicitly created by the DataLoader.
        # For single graph inference, we need to create it manually.
        if batch is None:
            batch = torch.zeros(x.shape[0], dtype=torch.long).to(x.device)

        x = self.conv1(x, edge_index)
        x = F.relu(x)
        x = self.conv2(x, edge_index)
        x = F.relu(x)
        
        x = global_mean_pool(x, batch) 
        
        x = F.dropout(x, training=self.training)
        x = self.fc(x)
        
        return F.log_softmax(x, dim=1)